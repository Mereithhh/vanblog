import type { Category } from 'src/scheme/category.schema';
import { editorKey } from 'src/utils/editorAccess';
import { rejectDemoWrite } from 'src/utils/demo';
import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateCategoryDto, ReorderCategoriesDto, UpdateCategoryDto } from 'src/types/category.dto';
import { AdminGuard } from 'src/provider/auth/auth.guard';
import { CategoryProvider } from 'src/provider/category/category.provider';
import { ISRProvider } from 'src/provider/isr/isr.provider';
import { ApiToken } from 'src/provider/swagger/token';

@ApiTags('category')
@UseGuards(...AdminGuard)
@ApiToken
@Controller('/api/admin/category/')
export class CategoryController {
  constructor(
    private readonly categoryProvider: CategoryProvider,
    private readonly isrProvider: ISRProvider,
  ) {}

  @Get('/all')
  async getAllTags(@Query('detail') withDetail?: string, @Req() req?: any) {
    let withAllData = false;
    if (withDetail && withDetail == 'true') withAllData = true;
    const categories = await this.categoryProvider.getAllCategories(withAllData);
    const data =
      withAllData && editorKey(req)
        ? (categories as Category[]).map(({ name, parentName, order }) => ({ name, parentName, order }))
        : categories;
    return {
      statusCode: 200,
      data,
    };
  }

  @Get('/:name')
  async getArticlesByName(@Param('name') name: string) {
    const data = await this.categoryProvider.getArticlesByCategory(name, true);
    return {
      statusCode: 200,
      data,
    };
  }

  @Post()
  async createCategory(@Body() body: CreateCategoryDto) {
    rejectDemoWrite();
    const data = await this.categoryProvider.addOne(body.name);
    this.isrProvider.activeAll('创建分类触发增量渲染！');
    return {
      statusCode: 200,
      data,
    };
  }

  @Delete('/:name')
  async deleteCategory(@Param('name') name: string) {
    rejectDemoWrite();
    const data = await this.categoryProvider.deleteOne(name);
    this.isrProvider.activeAll('删除分类触发增量渲染！');
    return {
      statusCode: 200,
      data,
    };
  }

  @Put('/all/order')
  async reorderCategories(@Body() body: ReorderCategoriesDto) {
    rejectDemoWrite();
    const data = await this.categoryProvider.reorderCategories(body?.names);
    this.isrProvider.activeAll('调整分类顺序触发增量渲染！');
    return {
      statusCode: 200,
      data,
    };
  }

  @Put('/:name')
  async updateCategoryByName(@Param('name') name: string, @Body() updateDto: UpdateCategoryDto) {
    rejectDemoWrite();
    const data = await this.categoryProvider.updateCategoryByName(name, updateDto);
    this.isrProvider.activeAll('更新分类触发增量渲染！');
    return {
      statusCode: 200,
      data,
    };
  }
}
