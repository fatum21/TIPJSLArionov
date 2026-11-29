export class ApiError extends Error {
  constructor(message, {
    kind,
    status = null,
    code = null,
    details = null,
    url = null,
    cause,
  } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.details = details;
    this.url = url;
  }
}

const ALLOWED_METHODS = new Set(["GET", "POST", "PATCH", "DELETE"]);

function assertBaseUrl(baseUrl) {
  if (typeof baseUrl !== "string" || baseUrl.trim() === "") {
    throw new TypeError("baseUrl должен быть непустой строкой");
  }
  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new TypeError("baseUrl должен быть абсолютным адресом");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new TypeError("baseUrl должен использовать http или https");
  }
  if (url.search !== "" || url.hash !== "") {
    throw new TypeError("baseUrl не должен содержать query и hash");
  }
  return url.href.replace(/\/+$/, "");
}

// Соединяет абсолютный baseUrl, путь и непустые query-параметры.
export function buildUrl(baseUrl, path, query = {}) {
  const base = assertBaseUrl(baseUrl);
  if (typeof path !== "string" || path.trim() === "") {
    throw new TypeError("path должен быть непустой строкой");
  }
  const url = new URL(`${base}/${path.replace(/^\/+/, "")}`);
  for (const [name, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    url.searchParams.set(name, String(value));
  }
  return url.href;
}

// requestJson(path, { method, query, body, signal, timeoutMs } = {})
// поддерживает GET, POST, PATCH и DELETE; ответ 204 преобразуется в null.
export function createApiClient({
  baseUrl,
  fetchFn = globalThis.fetch,
  timeoutMs = 3000,
} = {}) {
  const normalizedBaseUrl = assertBaseUrl(baseUrl);
  if (typeof fetchFn !== "function") {
    throw new TypeError("fetchFn должен быть функцией");
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError("timeoutMs должен быть положительным целым числом");
  }

  async function requestJson(path, {
    method = "GET",
    query,
    body,
    signal,
    timeoutMs: callTimeoutMs,
  } = {}) {
    const httpMethod = String(method).toUpperCase();
    if (!ALLOWED_METHODS.has(httpMethod)) {
      throw new TypeError(`Метод ${method} не поддерживается`);
    }
    if (httpMethod === "GET" && body !== undefined) {
      throw new TypeError("GET-запрос не должен содержать тело");
    }
    const effectiveTimeout = callTimeoutMs ?? timeoutMs;
    if (!Number.isInteger(effectiveTimeout) || effectiveTimeout <= 0) {
      throw new TypeError("timeoutMs должен быть положительным целым числом");
    }

    const url = buildUrl(normalizedBaseUrl, path, query);
    const headers = { Accept: "application/json" };
    let payload;
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }

    const timeoutSignal = AbortSignal.timeout(effectiveTimeout);
    const combinedSignal = signal
      ? AbortSignal.any([signal, timeoutSignal])
      : timeoutSignal;

    let response;
    try {
      response = await fetchFn(url, {
        method: httpMethod,
        headers,
        body: payload,
        signal: combinedSignal,
      });
    } catch (cause) {
      if (signal?.aborted) {
        throw new ApiError("Запрос отменён вызывающим кодом.", {
          kind: "aborted",
          url,
          cause,
        });
      }
      if (timeoutSignal.aborted) {
        throw new ApiError("Превышено время ожидания ответа.", {
          kind: "timeout",
          url,
          cause,
        });
      }
      throw new ApiError("Сервер недоступен: сетевая ошибка.", {
        kind: "network",
        url,
        cause,
      });
    }

    if (!(response instanceof Response)) {
      throw new ApiError("Клиент получил значение, не являющееся Response.", {
        kind: "invalid-response",
        url,
      });
    }

    // HTTP-ошибка проверяется до Content-Type успешного ответа.
    if (!response.ok) {
      let errorPayload = null;
      try {
        errorPayload = await response.json();
      } catch {
        errorPayload = null;
      }
      const errorBody = errorPayload && typeof errorPayload === "object"
        ? errorPayload.error
        : null;
      throw new ApiError(
        errorBody?.message ?? `Сервер вернул ошибку HTTP ${response.status}.`,
        {
          kind: "http",
          status: response.status,
          code: errorBody?.code ?? null,
          details: errorBody?.details ?? null,
          url,
        },
      );
    }

    if (response.status === 204) {
      return null;
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      throw new ApiError("Ожидался ответ в формате JSON.", {
        kind: "invalid-response",
        url,
      });
    }

    try {
      return await response.json();
    } catch (cause) {
      throw new ApiError("Не удалось разобрать JSON ответа.", {
        kind: "invalid-response",
        url,
        cause,
      });
    }
  }

  return { requestJson };
}
