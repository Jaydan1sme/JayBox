/** Optional loopback adapter for developers. Construct explicitly to permit network calls. */
export interface RecordInput { game: "mines" | "dice" | "cards"; result: string }
export interface SavedRecord extends RecordInput { id: number; createdAt: string }
export interface RemoteRule { rank: string; title: string; description: string }
interface Envelope<T> { code: number; message: string; data: T }

export function localBackend(enabled = false) {
  function request<T>(path: string, method: "GET" | "POST" | "PUT" = "GET", body?: object): Promise<T> {
    if (!enabled) return Promise.reject(new Error("本地开发服务未启用"));
    return new Promise((resolve, reject) => wx.request({
      url: "http://127.0.0.1:8080/api/" + path, method, data: body,
      timeout: 3000,
      success(response) {
        const envelope = response.data as unknown as Envelope<T>;
        if (response.statusCode >= 200 && response.statusCode < 300 && envelope?.code === 0) resolve(envelope.data);
        else reject(new Error(envelope?.message || "本地服务响应异常"));
      },
      fail() { reject(new Error("无法连接本地开发服务")); }
    }));
  }
  return {
    health: () => request<{status:string}>("health"),
    configs: () => request<{version:string;games:string[]}>("configs"),
    records: (game?: RecordInput["game"]) => request<SavedRecord[]>("records" + (game ? "?game=" + game : "")),
    saveRecord: (record: RecordInput) => request<SavedRecord>("records", "POST", record),
    rules: () => request<RemoteRule[]>("rules"),
    saveRule: (rule: RemoteRule) => request<RemoteRule>("rules/" + encodeURIComponent(rule.rank), "PUT",
      {title: rule.title, description: rule.description})
  };
}
