// The rehype transformer appends elements and attributes in place.
export interface FixtureNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: FixtureNode[];
}
