
export async function sum(c) {
    const body = await c.req.json();
	const history = body.history || []
    
    const messagessummarizes = await c.env.AI.run("@cf/ibm-granite/granite-4.0-h-micro",{
		message : [
			{ role : "system", content : "Summarize the conversation in at most 5 short bullets. Keep names and facts verbatim." },
			...history
		],
        max_tokens: 200,
	})
    const message = messagessummarizes.choices[0].message;
	const content = message.content || ""
    console.log(content);
    
    return content
}