import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { ApiToken } from 'src/provider/swagger/token';
import { JsonRpcRequest, McpProvider, MCP_TOOLS } from 'src/provider/mcp/mcp.provider';
import { version } from 'src/utils/loadConfig';

@ApiTags('mcp')
@Controller('/api/mcp')
export class McpController {
  constructor(private readonly mcpProvider: McpProvider) {}

  @Get()
  getServerInfo() {
    return {
      statusCode: 200,
      data: {
        name: 'vanblog-mcp-server',
        version: version || '1.0.0',
        protocol: 'Model Context Protocol (Streamable HTTP JSON-RPC 2.0)',
        endpoint: '/api/mcp',
        auth: 'Authorization: Bearer <API_TOKEN> 或 Header token: <API_TOKEN>',
        toolsCount: MCP_TOOLS.length,
        tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
      },
    };
  }

  @Post()
  @UseGuards(...AdminGuard)
  @ApiToken
  @HttpCode(200)
  async handleJsonRpc(
    @Body() body: JsonRpcRequest | JsonRpcRequest[],
    @Req() req: Request,
    @Res() res: Response,
  ) {
    if (Array.isArray(body)) {
      const results = [];
      for (const item of body) {
        const r = await this.mcpProvider.handleRpc(item, req.user);
        if (r !== null) results.push(r);
      }
      if (!results.length) {
        return res.status(202).send();
      }
      return res.json(results);
    }

    const result = await this.mcpProvider.handleRpc(body, req.user);
    if (result === null) {
      return res.status(202).send();
    }
    return res.json(result);
  }
}
