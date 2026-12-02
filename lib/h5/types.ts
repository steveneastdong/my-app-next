/** 后端统一响应结构 */
export type ApiResult<T> = {
  code: number;
  msg?: string;
  message?: string;
  data: T;
  success?: boolean;
};

export type Pagination<T> = {
  list: T[];
  currPageNum: number;
  pageSize: number;
  totalPage: number;
  totalRecord: number;
};
