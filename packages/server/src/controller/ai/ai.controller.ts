import { MetaProvider } from 'src/provider/meta/meta.provider';
import { communityEndpoint, communityHost, officialGateway } from './community.controller';
import { isDemoSite, rejectDemoWrite } from 'src/utils/demo';
import { Body, Controller, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ApiToken } from 'src/provider/swagger/token';
import { AiPolishAction, AiProvider, forUsage } from 'src/provider/ai/ai.provider';
import {
  AgentHarnessProvider,
  AgentPageContext,
  AgentSkillId,
} from 'src/provider/ai/agent.harness';

@ApiTags('admin-ai')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/ai')
export class AiController {
  constructor(
    private readonly aiProvider: AiProvider,
    private readonly agentHarness: AgentHarnessProvider,
    private readonly meta: MetaProvider,
  ) {}

  // The editor needs availability only. Keep profile details in Settings.
  @Get('writing-status')
  async writingStatus() {
    const isDemo = isDemoSite();
    const setting = await this.aiProvider.getSetting(true);
    const endpoint = communityEndpoint();
    const available = endpoint && communityHost((await this.meta.getSiteInfo())?.baseUrl);
    const ready = (usage: 'editing' | 'writing' | 'metadata') => {
      if (isDemo || !setting.enabled) return false;
      const route = setting.routes?.[usage];
      if (route && !setting.profiles?.some((profile) => profile.id === route)) return false;
      const profile = forUsage(setting, usage);
      return Boolean(profile.apiKey && profile.model && profile.baseUrl);
    };
    return {
      statusCode: 200,
      data: {
        ...(endpoint ? {
          community: !!available,
          ...(!available ? { communityBlocked: 'origin' } : {}),
          ...(endpoint !== officialGateway ? { customGateway: endpoint } : {}),
        } : {}),
        isDemo,
        editing: ready('editing'),
        writing: ready('writing'),
        metadata: ready('metadata'),
      },
    };
  }

  @Get('setting')
  async getSetting() {
    const data = { ...(await this.aiProvider.getSetting(true)), isDemo: isDemoSite() };
    return { statusCode: 200, data };
  }

  @Put('setting')
  async updateSetting(@Body() body: any) {
    rejectDemoWrite();
    const data = await this.aiProvider.updateSetting(body);
    return { statusCode: 200, data };
  }

  @Post('models')
  async models(@Body() body: any) {
    rejectDemoWrite('演示站不调用模型');
    return { statusCode: 200, data: await this.aiProvider.models(body) };
  }

  @Post('test')
  async test(@Body() body: any) {
    rejectDemoWrite('演示站不调用模型，请在自己的博客中测试');
    const cfg = await this.aiProvider.probeSetting(body);
    const data = await this.aiProvider.testResolved(cfg);
    if (data.ok && body.checkTools === true) {
      const tools = await this.agentHarness.probeTools(cfg);
      return { statusCode: 200, data: { ...data, tools } };
    }
    return { statusCode: 200, data };
  }

  @Post('polish')
  async polish(
    @Body()
    body: {
      content: string;
      title?: string;
      action?: AiPolishAction;
      instruction?: string;
    },
  ) {
    rejectDemoWrite('演示站不调用模型，请在自己的博客中测试');
    const data = await this.aiProvider.polish(body);
    return { statusCode: 200, data };
  }

  @Post('mcp/test')
  async testExternalMcp(@Body() body: any) {
    rejectDemoWrite('演示站禁止测试外部 MCP 服务！');
    const data = await this.agentHarness.testExternalMcpServer(body || {});
    return { statusCode: 200, data };
  }

  @Get('agent/meta')
  async getAgentMeta() {
    const data = await this.agentHarness.getMeta();
    return { statusCode: 200, data };
  }

  @Post('agent/chat')
  async agentChat(
    @Body()
    body: {
      messages: Array<{ role: 'user' | 'assistant'; content: string }>;
      skillId?: AgentSkillId;
      pageContext?: AgentPageContext;
      autoApprove?: boolean;
      sessionScope?: string;
    },
    @Req() req: Request,
    @Res() res: Response,
  ) {
    this.initSseHeaders(res);
    const ac = new AbortController();
    req.on('close', () => ac.abort());

    try {
      await this.agentHarness.runChat(
        body,
        (req as any).user,
        (event) => {
          if (!res.writableEnded) {
            res.write(`data: ${JSON.stringify(event)}\n\n`);
          }
        },
        ac.signal,
      );
    } catch (err: any) {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ type: 'error', message: err?.message || 'Agent 执行异常' })}\n\n`);
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  }

  @Post('agent/approve')
  async agentApprove(
    @Body() body: { approvalId: string; approved: boolean },
    @Req() req: Request,
    @Res() res: Response,
  ) {
    this.initSseHeaders(res);
    const ac = new AbortController();
    req.on('close', () => ac.abort());

    try {
      await this.agentHarness.resolveApproval(
        String(body?.approvalId || ''),
        Boolean(body?.approved),
        (req as any).user,
        (event) => {
          if (!res.writableEnded) {
            res.write(`data: ${JSON.stringify(event)}\n\n`);
          }
        },
        ac.signal,
      );
    } catch (err: any) {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ type: 'error', message: err?.message || '审批执行异常' })}\n\n`);
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  }

  private initSseHeaders(res: Response) {
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
  }
}
