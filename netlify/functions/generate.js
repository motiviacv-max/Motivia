exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ erreur: "Méthode non autorisée" }) };
  }
  try {
    const { poste, entreprise, profil } = JSON.parse(event.body || "{}");
    if (!poste || !profil) {
      return { statusCode: 400, body: JSON.stringify({ erreur: "Poste et profil obligatoires" }) };
    }
    const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
    const prompt = `Tu es un expert en recrutement. Rédige en français une lettre de motivation professionnelle, claire et convaincante (environ 250 mots).
Poste visé : ${poste}
Entreprise : ${entreprise || "non précisée"}
Profil du candidat : ${profil}
Règles : n'invente aucune information absente du profil, n'utilise pas de crochets ni de texte à compléter, et termine par une formule de politesse.`;

    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      }
    );
    const data = await r.json();
    const texte = (data.candidates?.[0]?.content?.parts || []).map(p => p.text).join("");
    if (!texte) {
      return { statusCode: 500, body: JSON.stringify({ erreur: data.error?.message || "Pas de réponse de l'IA" }) };
    }
    return { statusCode: 200, body: JSON.stringify({ texte }) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ erreur: "Erreur serveur" }) };
  }
};
