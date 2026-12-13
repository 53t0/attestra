export interface StorageService {
  upload(params: {
    key: string;
    body: ArrayBuffer | Uint8Array;
    contentType: string;
  }): Promise<{ key: string }>;
  getSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;
  downloadBytes(key: string): Promise<{ data: ArrayBuffer; contentType: string }>;
  remove(keys: string[]): Promise<void>;
}

export class SupabaseStorageService implements StorageService {
  private readonly baseUrl: string;
  private readonly serviceRoleKey: string;
  private readonly bucket: string;

  constructor(params: {
    supabaseUrl: string;
    serviceRoleKey: string;
    bucket: string;
  }) {
    this.baseUrl = params.supabaseUrl.replace(/\/+$/, "");
    this.serviceRoleKey = params.serviceRoleKey;
    this.bucket = params.bucket;
  }

  private authHeaders(extra?: Record<string, string>): HeadersInit {
    return {
      Authorization: `Bearer ${this.serviceRoleKey}`,
      apikey: this.serviceRoleKey,
      ...extra,
    };
  }

  private encodePath(key: string): string {
    return key
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/");
  }

  async upload(params: {
    key: string;
    body: ArrayBuffer | Uint8Array;
    contentType: string;
  }): Promise<{ key: string }> {
    const encodedKey = this.encodePath(params.key);
    const url = `${this.baseUrl}/storage/v1/object/${this.bucket}/${encodedKey}`;
    const payload =
      params.body instanceof Uint8Array
        ? new Uint8Array(params.body)
        : params.body;
    const res = await fetch(url, {
      method: "POST",
      headers: this.authHeaders({
        "Content-Type": params.contentType,
        "x-upsert": "true",
      }),
      body: payload,
    });

    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Supabase upload failed (${res.status}): ${msg}`);
    }

    return { key: params.key };
  }

  async getSignedUrl(key: string, expiresInSeconds = 900): Promise<string> {
    const encodedKey = this.encodePath(key);
    const url = `${this.baseUrl}/storage/v1/object/sign/${this.bucket}/${encodedKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: this.authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ expiresIn: expiresInSeconds }),
    });

    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Supabase signed URL failed (${res.status}): ${msg}`);
    }

    const data = (await res.json()) as { signedURL?: string };
    if (!data.signedURL) {
      throw new Error("Supabase signed URL response missing signedURL");
    }

    return data.signedURL.startsWith("http")
      ? data.signedURL
      : `${this.baseUrl}/storage/v1${data.signedURL}`;
  }

  async downloadBytes(
    key: string,
  ): Promise<{ data: ArrayBuffer; contentType: string }> {
    const encodedKey = this.encodePath(key);
    const url = `${this.baseUrl}/storage/v1/object/authenticated/${this.bucket}/${encodedKey}`;
    const res = await fetch(url, {
      method: "GET",
      headers: this.authHeaders(),
    });

    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Supabase download failed (${res.status}): ${msg}`);
    }

    return {
      data: await res.arrayBuffer(),
      contentType: res.headers.get("content-type") ?? "application/octet-stream",
    };
  }

  async remove(keys: string[]): Promise<void> {
    if (keys.length === 0) return;

    const url = `${this.baseUrl}/storage/v1/object/${this.bucket}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: this.authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ prefixes: keys }),
    });

    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Supabase remove failed (${res.status}): ${msg}`);
    }
  }
}

export function createStorageService(env: {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_STORAGE_BUCKET?: string;
}): StorageService | null {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  return new SupabaseStorageService({
    supabaseUrl: env.SUPABASE_URL,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
    bucket: env.SUPABASE_STORAGE_BUCKET || "documents",
  });
}
