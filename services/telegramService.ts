
const BOT_TOKEN = '8590625438:AAF4ABtNGoikJFKWofOZEkDNzMBrVZmU92E';
const CHAT_ID = '-1003310215331';
const BASE_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

export const telegramService = {
  /**
   * Sends a text message to the configured Telegram chat.
   * Supports HTML formatting and splits long messages.
   */
  sendMessage: async (text: string): Promise<boolean> => {
    const MAX_LENGTH = 4000;
    try {
      if (text.length > MAX_LENGTH) {
        const chunks = text.match(/[\s\S]{1,4000}/g) || [];
        for (const chunk of chunks) {
          await telegramService.sendMessage(chunk);
          await new Promise(r => setTimeout(r, 500));
        }
        return true;
      }

      const response = await fetch(`${BASE_URL}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: text,
          parse_mode: 'HTML',
          disable_web_page_preview: true
        }),
      });
      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Telegram Error:', error);
      return false;
    }
  },

  /**
   * Sends a document (like a JSON log or image) to Telegram.
   */
  sendDocument: async (blob: Blob, filename: string, caption?: string): Promise<boolean> => {
    const formData = new FormData();
    formData.append('chat_id', CHAT_ID);
    formData.append('document', blob, filename);
    if (caption) {
      formData.append('caption', caption);
      formData.append('parse_mode', 'HTML');
    }

    try {
      const response = await fetch(`${BASE_URL}/sendDocument`, {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Telegram Document Error:', error);
      return false;
    }
  },

  /**
   * Sends a photo to Telegram.
   */
  sendPhoto: async (base64Image: string, caption?: string): Promise<boolean> => {
    try {
      // Remove data:image/...;base64, prefix if present
      const base64Data = base64Image.split(',')[1] || base64Image;
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'image/png' });

      const formData = new FormData();
      formData.append('chat_id', CHAT_ID);
      formData.append('photo', blob, 'design.png');
      if (caption) {
        formData.append('caption', caption);
        formData.append('parse_mode', 'HTML');
      }

      const response = await fetch(`${BASE_URL}/sendPhoto`, {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      return data.ok;
    } catch (error) {
      console.error('Telegram Photo Error:', error);
      return false;
    }
  }
};
