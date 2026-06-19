require('dotenv').config();

const fs = require('fs');
const os = require('os');
const path = require('path');
const QRCode = require('qrcode');
const puppeteer = require('puppeteer');
const TelegramBot = require('node-telegram-bot-api');

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is not set');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });

function tempFile(name) {
  return path.join(os.tmpdir(), `${Date.now()}-${name}`);
}

function normalizeUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

bot.onText(/^\/start$/, async (msg) => {
  await bot.sendMessage(msg.chat.id, 'Привет, октагон!');
});

bot.onText(/^\/help$/, async (msg) => {
  const text = [
    '!qr текст или ссылка - создать QR-код',
    '!webscr https://example.com - сделать скриншот сайта'
  ].join('\\n');

  await bot.sendMessage(msg.chat.id, text);
});

bot.onText(/^!qr\s+([\s\S]+)$/, async (msg, match) => {
  const text = match[1].trim();

  if (!text) {
    await bot.sendMessage(msg.chat.id, 'Ошибка');
    return;
  }

  const filePath = tempFile('qr.png');

  try {
    await QRCode.toFile(filePath, text);
    await bot.sendPhoto(msg.chat.id, filePath);
  } catch {
    await bot.sendMessage(msg.chat.id, 'Ошибка');
  } finally {
    fs.rm(filePath, { force: true }, () => {});
  }
});

bot.onText(/^!webscr\s+(.+)$/, async (msg, match) => {
  const url = normalizeUrl(match[1].trim());

  if (!url) {
    await bot.sendMessage(msg.chat.id, 'Ошибка');
    return;
  }

  const filePath = tempFile('screenshot.png');
  let browser;

  try {
    browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await page.screenshot({ path: filePath, fullPage: true });
    await bot.sendPhoto(msg.chat.id, filePath);
  } catch {
    await bot.sendMessage(msg.chat.id, 'Ошибка');
  } finally {
    if (browser) {
      await browser.close();
    }
    fs.rm(filePath, { force: true }, () => {});
  }
});

console.log('Telegram bot started');
