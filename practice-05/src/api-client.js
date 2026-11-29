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

// Создаёт URL относительно baseUrl и добавляет непустые параметры query.
// Значения кодируются средствами URL и URLSearchParams, а не вручную.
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

function isTimeoutError(signal) {
  return Boolean(signal?.aborted);
}

// fetchFn передаётся явно, чтобы модуль можно было проверить без реальной сети.
// Возвращаемый объект: { requestJson(path, { query, signal, timeoutMs } = {}) }.
export function createApiClient({
  baseUrl,
  fetchFn = globalThis.fetch,
  timeoutMs = 2000,
} = {}) {
  const normalizedBaseUrl = assertBaseUrl(baseUrl);
  if (typeof fetchFn !== "function") {
    throw new TypeError("fetchFn должен быть функцией");
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError("timeoutMs должен быть положительным целым числом");
  }

  async function requestJson(path, { query, signal, timeoutMs: callTimeoutMs } = {}) {
    const effectiveTimeout = callTimeoutMs ?? timeoutMs;
    if (!Number.isInteger(effectiveTimeout) || effectiveTimeout <= 0) {
      throw new TypeError("timeoutMs должен быть положительным целым числом");
    }
    const url = buildUrl(normalizedBaseUrl, path, query);
    const timeoutSignal = AbortSignal.timeout(effectiveTimeout);
    const combinedSignal = signal
      ? AbortSignal.any([signal, timeoutSignal])
      : timeoutSignal;

    let response;
    try {
      response = await fetchFn(url, {
        method: "GET",
        headers: { Accept: "application/json" },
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
      if (isTimeoutError(timeoutSignal)) {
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

    if (!response.ok) {
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
      const errorBody = payload && typeof payload === "object" ? payload.error : null;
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
