import { GoogleGenAI } from "@google/genai";
import { Client } from "../types";
import { getApiKey } from "./storageService";

const MODEL_ID = 'gemini-2.5-flash';

// Helper to get a fresh instance with the current key
const getAI = () => {
  const apiKey = getApiKey() || process.env.API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
};

export const generateSalesScript = async (client: Client): Promise<string> => {
  const ai = getAI();
  if (!ai) return "⚠️ Error: API Key faltante. Ve a Configuración para agregarla.";

  const prompt = `
    Actúa como un experto vendedor de Planes de Ahorro de autos en Argentina (Fiat, VW, Peugeot).
    Genera un guión de venta corto, empático y persuasivo para:
    
    Cliente: ${client.name}
    Marca: ${client.brand}
    Modelo: ${client.modelInterest || 'General'}
    Estado: ${client.status}
    Probabilidad actual: ${client.probability || 0}%
    Historial: ${(client.notes || []).map(n => n.content).join('; ')}
    
    El objetivo es avanzar al siguiente estado. Usa técnicas de cierre si la probabilidad es alta.
    Si es "Nuevo", usa apertura de curiosidad.
    Si es "Negociación", habla de oportunidades de licitación.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
    });
    return response.text || "No se pudo generar el guión.";
  } catch (error) {
    console.error("Error generating script:", error);
    return "Ocurrió un error al contactar al asistente de IA. Verifica tu API Key.";
  }
};

export const analyzeClientPotential = async (client: Client): Promise<string> => {
  const ai = getAI();
  if (!ai) return "⚠️ Error: API Key faltante. Ve a Configuración para agregarla.";

  const prompt = `
    Como Gerente de Ventas de Planes de Ahorro, analiza este cliente:
    ${JSON.stringify(client)}
    
    Dame un reporte breve con:
    1. Estimación real de cierre (Baja/Media/Alta).
    2. Próximo paso recomendado (Acción concreta).
    3. Una pregunta clave para hacerle al cliente ahora mismo.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
    });
    return response.text || "No se pudo analizar el cliente.";
  } catch (error) {
    console.error("Error analyzing client:", error);
    return "Error al analizar. Verifica tu API Key.";
  }
};

export const handleObjection = async (objecion: string, brand: string): Promise<string> => {
  const ai = getAI();
  if (!ai) return "⚠️ Error: API Key faltante. Ve a Configuración para agregarla.";

  const prompt = `
    Soy vendedor de planes de ahorro de ${brand}. El cliente me dice esta objeción:
    "${objecion}"
    
    Dame 2 respuestas posibles para rebatir esta objeción y recuperar el control de la venta.
    Una respuesta debe ser lógica/financiera y la otra emocional.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
    });
    return response.text || "No se pudo generar respuesta.";
  } catch (error) {
    return "Error al procesar objeción.";
  }
};

export const calculateWinProbability = async (client: Client): Promise<{ score: number, reason: string }> => {
  const ai = getAI();
  if (!ai) return { score: 0, reason: "Falta API Key" };

  const notesContent = (client.notes || []).slice(0, 10).map(n => 
    `[${new Date(n.timestamp).toLocaleDateString()}] ${n.content}`
  ).join(' | ');

  const prompt = `
    Actúa como un Auditor de Riesgo de Ventas (Estricto y Conservador).
    Calcula la probabilidad matemática de cierre (0 a 100) para este cliente de Plan de Ahorro.
    
    Datos del Cliente:
    - Estado: ${client.status}
    - Presupuesto: ${client.budget ? '$'+client.budget : 'NO DEFINIDO'}
    - Modelo: ${client.modelInterest || 'Genérico'}
    - Antigüedad Lead: ${Math.floor((Date.now() - client.createdAt) / (1000 * 60 * 60 * 24))} días
    - Historial reciente: ${notesContent}
    
    REGLAS DE PENALIZACIÓN (Aplícalas estrictamente):
    1. Si tiene notas de "No contesta" o "Buzón" recientes: Resta 15-20 puntos.
    2. Si NO tiene presupuesto definido: La probabilidad MÁXIMA es 30%.
    3. Si la última nota tiene más de 7 días: Resta 20 puntos (Lead enfriado).
    4. Si objeta precio/cuota: Mantener bajo (sub 40%) hasta que resuelva.
    5. Solo dar >70% si hay "Acuerdo", "Licitación" o "Seña" mencionada explícitamente.
    6. Estado "Perdido" es 0%. Estado "Venta Cerrada" es 100%.

    Responde ÚNICAMENTE un objeto JSON con este formato exacto:
    { "score": number, "reason": "Explica brevemente qué factores bajaron o subieron la nota" }
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    
    const text = response.text || "{}";
    const cleanText = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanText);
  } catch (error) {
    console.error("Error calculating probability:", error);
    return { score: client.probability || 0, reason: "Error al calcular con IA" };
  }
};