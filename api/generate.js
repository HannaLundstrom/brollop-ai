module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Endast POST-anrop är tillåtna' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY saknas i Vercels inställningar' });
  }

  const { moduler, vibe } = req.body || {};

  const prompt = `
    Skapa en komplett, modern, stilren och mobilanpassad bröllopshemsida i en enda HTML-fil (med all CSS inbäddad i en <style>-tagg och Google Fonts om det passar).
    Stil och känsla: ${vibe || 'Skandinavisk minimalism, tidlös och elegant'}.
    Inkludera ENDAST följande sektioner: ${(moduler || []).join(', ')}.
    Skriv all text på naturlig svenska med snygga exempeltexter.
    VIKTIGT: Svara ENDAST med ren HTML-kod som börjar med <!DOCTYPE html>. Inga förklaringar före eller efter, och inga markdown-block (som \`\`\`html).
  `;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const aiResponse = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await aiResponse.json();

    if (!aiResponse.ok) {
      return res.status(500).json({
        error: data.error?.message || 'Fel från Gemini API'
      });
    }

    let generatedHtml = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Ta bort eventuella markdown-tecken om AI:n råkade skriva ```html
    generatedHtml = generatedHtml.replace(/^```html\s*/i, '').replace(/```$/i, '').trim();

    return res.status(200).json({ html: generatedHtml });

  } catch (error) {
    return res.status(500).json({ error: 'Serverfel: ' + error.message });
  }
};
