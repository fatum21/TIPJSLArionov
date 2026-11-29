// КР2, задание 1. Два вызова validateTaskDraft из ПР4.
// tasks = [], draft.id = "20", draft.priority = "high".
import { validateTaskDraft } from "../practice-04/src/form-validation.js";

const draft = { id: "20", title: "  Изучить localStorage  ", priority: "high" };

console.log("Вызов 1: title = " + JSON.stringify(draft.title));
console.log(JSON.stringify(validateTaskDraft(draft, [])));

console.log("");
console.log("Вызов 2: title = " + JSON.stringify("   "));
console.log(JSON.stringify(validateTaskDraft({ ...draft, title: "   " }, [])));
