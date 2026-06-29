import { IndustryComparison } from "../types";
import { aiApi } from "../lib/api/ai.api";

export const getStrategicAnalysis = async (
  metrics: IndustryComparison[],
  context: string,
) => {
  const prompt = `
    به عنوان یک تحلیلگر خبره مالی، داده‌های زیر را که مقایسه عملکرد شرکت با صنعت است تحلیل کنید:
    ${JSON.stringify(metrics)}
    
    محتوای اضافی: ${context}
    
    لطفاً موارد زیر را ارائه دهید:
    1. نقاط قوت و ضعف کلیدی (SWOT).
    2. تحلیل شکاف (Gap Analysis) نسبت به بهترین‌های صنعت.
    3. استراتژی‌های پیشنهادی برای بهبود ROIC و کاهش WACC.
    4. تحلیل ماتریس GE (اگر داده کافی است).
    
    پاسخ را به زبان فارسی حرفه‌ای و با فرمت Markdown برگردانید.
  `;

  try {
    const result = await aiApi.chat({
      prompt,
      context: "You are an expert financial analyst for FINOVATE 360.",
    });
    return result.content;
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return "خطا در دریافت تحلیل هوشمند. لطفا دوباره تلاش کنید.";
  }
};
