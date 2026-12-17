import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Response } from 'express';
import { config } from 'src/config';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { rejectDemoWrite } from 'src/utils/demo';

const folder = () => path.resolve(config.staticPath, '.attachments');
const filename = /^[a-f0-9-]{36}\.(pdf|mp4)$/;
const url = (id: string) => '/api/public/attachments/' + id;
function location(id: string) {
  if (!filename.test(id)) throw new NotFoundException();
  return path.join(folder(), id);
}
export function attachmentType(bytes: Buffer, name: string) {
  const ext = path.extname(name).toLowerCase();
  if (
    ext === '.pdf' &&
    bytes.subarray(0, 5).toString('ascii') === '%PDF-' &&
    bytes.subarray(-1024).includes('%%EOF')
  )
    return ext;
  if (
    ext === '.mp4' &&
    bytes.length >= 24 &&
    bytes.toString('ascii', 4, 8) === 'ftyp' &&
    bytes.readUInt32BE() >= 16 &&
    bytes.readUInt32BE() <= bytes.length &&
    /^(isom|iso[2-9]|mp4[12]|avc1|M4V )$/.test(bytes.toString('ascii', 8, 12))
  )
    return ext;
  throw new BadRequestException('Expected an MP4 video or a PDF document.');
}
@Controller('api')
export class AttachmentsController {
  @UseGuards(...AdminGuard)
  @Post('admin/attachments')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 50 * 1024 * 1024, files: 1 } }))
  async upload(@UploadedFile() file: Express.Multer.File) {
    rejectDemoWrite();
    if (!file?.buffer?.length) throw new BadRequestException();
    const id = randomUUID() + attachmentType(file.buffer, file.originalname);
    await fs.mkdir(folder(), { recursive: true });
    await fs.writeFile(location(id), file.buffer, { flag: 'wx' });
    return { statusCode: 200, data: { id, src: url(id) } };
  }
  @UseGuards(...AdminGuard)
  @Get('admin/attachments')
  async list() {
    const files = await fs.readdir(folder()).catch((err) => {
      if (err.code === 'ENOENT') return [];
      throw err;
    });
    const data = await Promise.all(
      files
        .filter((id) => filename.test(id))
        .map(async (id) => {
          const stat = await fs.stat(location(id));
          return { id, src: url(id), bytes: stat.size, time: stat.mtimeMs };
        }),
    );
    return { statusCode: 200, data: data.sort((a, b) => b.time - a.time) };
  }
  @UseGuards(...AdminGuard)
  @Delete('admin/attachments/:id')
  async remove(@Param('id') id: string) {
    rejectDemoWrite();
    await fs.rm(location(id), { force: true });
    return { statusCode: 200 };
  }
  @Get('public/attachments/:id')
  async download(@Param('id') id: string, @Res() res: Response) {
    const file = location(id);
    if (!(await fs.stat(file).catch(() => null))?.isFile()) throw new NotFoundException();
    const video = id.endsWith('.mp4');
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Type': video ? 'video/mp4' : 'application/pdf',
      'Content-Disposition': (video ? 'inline' : 'attachment') + '; filename="' + id + '"',
    });
    res.sendFile(file, { dotfiles: 'allow', acceptRanges: true });
  }
}
