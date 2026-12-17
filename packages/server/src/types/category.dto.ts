export class CreateCategoryDto {
  name: string;
}

export class UpdateCategoryDto {
  parentName?: string;
  name?: string;
  password?: string;
  private?: boolean;
  hidden?: boolean;
  order?: number;
}

export class ReorderCategoriesDto {
  names: string[];
}
export type CategoryType = 'category' | 'column';
