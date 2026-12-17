import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { GithubNotesTask } from 'src/schedule/github-notes.task';
import { rejectDemoWrite } from 'src/utils/demo';

@Controller('/api/admin/github-notes')
@UseGuards(...AdminGuard)
export class GithubNotesController {
  constructor(private readonly task: GithubNotesTask) {}

  @Get()
  async read() {
    return { statusCode: 200, data: await this.task.status() };
  }

  @Put()
  async configure(@Body() body: unknown) {
    rejectDemoWrite();
    return { statusCode: 200, data: await this.task.configure(body) };
  }

  @Post()
  async sync() {
    rejectDemoWrite();
    return { statusCode: 200, data: await this.task.run() };
  }
}
