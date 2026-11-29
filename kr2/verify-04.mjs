// КР2, задание 4. getTaskById(999) на работающем API ПР5: ошибка перехватывается.
import { createApiClient } from "../practice-05/src/api-client.js";
import { createTaskApi } from "../practice-05/src/task-api.js";

const client = createApiClient({
  baseUrl: "http://127.0.0.1:5505/api",
  timeoutMs: 3000,
});
const api = createTaskApi(client);

try {
  const task = await api.getTaskById(999);
  console.log("Неожиданный успех: " + JSON.stringify(task));
} catch (error) {
  console.log("kind: " + error.kind);
  console.log("status: " + error.status);
  console.log("message: " + error.message);
}
console.log("Исключение не вышло за пределы try/catch.");
