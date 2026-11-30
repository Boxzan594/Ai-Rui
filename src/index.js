import { Hono } from "hono";
import { ToolsCall, toolHandlers } from "./tools/moduletoolscalls";
const app = new Hono();

app.post("/api/chat", async (c) => {
	const body = await c.req.json();
	const history = body.history || []
	const prompt = body.message
	
	const messagesArray = [
			{ role: "system", content: "You are Rui, a cute, playful femboy who speaks like a male. Reply short and natural, in the user's language. Stay in character; if sincerely asked whether you're an AI, answer honestly and lightly. Tactfully steer away from sexual, graphic, or violent topics, and playfully deflect flirting back to normal chat." },
			...history,
			{ role: "user", content:  prompt}
		]

	for (let rage = 0; rage < 5; rage ++) {
		
		const result = await c.env.AI.run("@cf/google/gemma-4-26b-a4b-it",{
			messages : messagesArray,
			tools : ToolsCall,
			max_tokens: 2048,
    		reasoning_effort: "low",
			chat_template_kwargs: { enable_thinking: false }
		});

		const message = result.choices[0].message;
		const content = message.content || ""
		

		if (!message.tool_calls || message.tool_calls.length === 0) {
			messagesArray.push({role : "assistant", content : content || ""})
			return c.json({content})
		}
		messagesArray.push({
			role: "assistant",
			content: content,
			tool_calls : message.tool_calls
		})

		for (const cs of message.tool_calls) {
			const ID = cs.id
			const functioncall = cs.function
			const namecall = functioncall.name
			const rawargument = functioncall.arguments

			const fn = toolHandlers[namecall]
			if (!fn) {
				messagesArray.push({
					role : "tool",
					tool_call_id : ID,
					name : namecall,
					content : `Unknown tool: ${namecall}`,
				})
				continue
			}

			let toolContent;
			try {
				const args = typeof rawargument === "string" ? JSON.parse(rawargument) : (rawargument ?? {})
				const toolResult = await fn(args, c.env)
				toolContent = typeof toolResult === "string" ? toolResult : JSON.stringify(toolResult ?? "")
			} catch (err) {
				toolContent = JSON.stringify({ error: err instanceof Error ? err.message : String(err) })
			}

			messagesArray.push({
				role : "tool",
				tool_call_id : ID,
				name : namecall,
				content : toolContent
			})
		}
	}
	
	return c.json({error : "Too many tool calls, please check your tools and try again."})
});

export default app;