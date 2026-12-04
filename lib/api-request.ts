/**
 * 服务端和浏览器共用的接口定义：各模块用 apiRequest 描述“请求哪个接口、带什么参数”，
 * 浏览器用 request.ts 的 send 发出，服务端用 server.ts 的 serverSend 发出，接口路径和参数只写一次。
 */

/** 一个接口请求：路径 + 请求体；T 只用来标注返回数据的类型 */
export type ApiRequest<T> = { path: string; body: unknown; __result?: T };

export const apiRequest = <T>(path: string, body: unknown): ApiRequest<T> => ({ path, body });
