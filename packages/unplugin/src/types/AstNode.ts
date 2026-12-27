export interface AstNode {
  type: string;
  start: number;
  end: number;
  [key: string]: any;
}
