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
import { unzipSync } from 'fflate';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Response } from 'express';
import { config } from 'src/config';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { rejectDemoWrite } from 'src/utils/demo';

const folder = () => path.resolve(config.staticPath, '.attachments');
const types = {
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  zip: 'application/zip',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
// Inspect only the central directory. Never unpack user archives, even in memory.
function validArchive(bytes: Buffer, ext: string) {
  if (bytes.length < 22 || bytes.readUInt32LE(0) !== 0x04034b50) return false;
  const names = new Set<string>();
  try {
    unzipSync(bytes, {
      filter: ({ name }) => {
        if (names.size >= 10000 || names.has(name)) throw new Error('Invalid archive');
        names.add(name);
        return false;
      },
    });
  } catch {
    return false;
  }
  if (ext === '.zip') return names.size > 0;
  return (
    names.has('[Content_Types].xml') &&
    names.has('_rels/.rels') &&
    names.has(ext === '.docx' ? 'word/document.xml' : 'xl/workbook.xml') &&
    !Array.from(names).some((key) => /vbaProject\.bin$/i.test(key))
  );
}
const filename = /^[a-f0-9-]{36}\.(pdf|mp4|zip|docx|xlsx)$/;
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
  if (['.zip', '.docx', '.xlsx'].includes(ext) && validArchive(bytes, ext)) return ext;
  throw new BadRequestException('Expected a valid MP4, PDF, ZIP, DOCX or XLSX file.');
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
      'Content-Type': types[path.extname(id).slice(1) as keyof typeof types],
      'Content-Disposition': (video ? 'inline' : 'attachment') + '; filename="' + id + '"',
    });
    res.sendFile(file, { dotfiles: 'allow', acceptRanges: true });
  }
}
