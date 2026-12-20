export function practice(turns){
 const a=turns.at(-1).answer
 const options=[
 [/\b(team|collaborat\w*|colleagues?)\b/i,'What part of the team’s work did you personally own?'],
 [/\b(built|developed|implemented|created|designed)\b/i,'What trade-off did you make while building it, and why?'],
 [/\b(customer|client|users?)s?\b/i,'How did you check whether the people you served were satisfied?'],
 [/\b(improved|reduced|increased|grew|saved)\b/i,'How did you measure that change and isolate your contribution?'],
 [/\b(problem|issue|challenge|bug)\b/i,'How did you identify the root cause of that problem?']]
 for(const [re,q] of options)if(re.test(a)&&!turns.some(t=>t.question===q))return q
 let phrase=a.split(/[.!?\n]/).find(s=>s.trim())?.trim().split(/\s+/).slice(0,9).join(' ')||a.slice(0,40)
 return 'You said “'+phrase+'”. '+['Can you share a specific example?','What was the hardest decision involved?','What did you do next?','How did you evaluate the outcome?','What would you do differently today?','What feedback did you receive?','How would you apply that lesson here?'][turns.length-1]
}

