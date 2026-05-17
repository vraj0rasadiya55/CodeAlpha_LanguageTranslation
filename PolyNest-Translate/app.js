/**
 * PolyNest Translate - Core Script
 * Features: Translation API fetch, language swapping, copy to clipboard, and Web Speech synthesis.
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const sourceLangSelect = document.getElementById('source-lang');
  const targetLangSelect = document.getElementById('target-lang');
  const sourceText = document.getElementById('source-text');
  const targetText = document.getElementById('target-text');
  const charCount = document.getElementById('char-count');
  const clearBtn = document.getElementById('clear-btn');
  const swapBtn = document.getElementById('swap-btn');
  const copyBtn = document.getElementById('copy-btn');
  const ttsBtn = document.getElementById('tts-btn');
  const translateBtn = document.getElementById('translate-btn');
  const loader = document.getElementById('loader');

  // Locale codes mapping for Web Speech Synthesis
  const localeMapping = {
    'en': 'en-US',
    'es': 'es-ES',
    'fr': 'fr-FR',
    'de': 'de-DE',
    'it': 'it-IT',
    'pt': 'pt-PT',
    'hi': 'hi-IN',
    'zh-CN': 'zh-CN',
    'ja': 'ja-JP',
    'ru': 'ru-RU',
    'ar': 'ar-SA'
  };

  // State
  let isTranslating = false;

  // Update humanized dynamic translate button text
  function updateTranslateButtonText() {
    const selectedOption = targetLangSelect.options[targetLangSelect.selectedIndex];
    const langName = selectedOption.text;
    translateBtn.querySelector('span').textContent = `Translate to ${langName}`;
  }

  // Initialize buttons & button text
  updateActionButtonsState();
  updateTranslateButtonText();

  // Listen for target language changes to update humanized text
  targetLangSelect.addEventListener('change', updateTranslateButtonText);

  // Character counter and input detection
  sourceText.addEventListener('input', () => {
    const textLength = sourceText.value.length;
    charCount.textContent = textLength;
    updateActionButtonsState();
    
    // Clear translation if source text is cleared
    if (textLength === 0) {
      targetText.value = '';
      updateActionButtonsState();
    }
  });

  // Clear text action
  clearBtn.addEventListener('click', () => {
    sourceText.value = '';
    targetText.value = '';
    charCount.textContent = '0';
    updateActionButtonsState();
    sourceText.focus();
  });

  // Swap languages action
  swapBtn.addEventListener('click', () => {
    const tempLang = sourceLangSelect.value;
    sourceLangSelect.value = targetLangSelect.value;
    targetLangSelect.value = tempLang;

    const tempText = sourceText.value;
    sourceText.value = targetText.value;
    targetText.value = tempText;

    charCount.textContent = sourceText.value.length;
    updateActionButtonsState();
    updateTranslateButtonText();
  });

  // Translate Action
  translateBtn.addEventListener('click', performTranslation);

  // Allow Command/Ctrl + Enter to translate
  sourceText.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      performTranslation();
    }
  });

  // Copy translation text to clipboard
  copyBtn.addEventListener('click', async () => {
    const text = targetText.value;
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      
      // Temporary Copied visual feedback
      copyBtn.classList.add('copied-active');
      setTimeout(() => {
        copyBtn.classList.remove('copied-active');
      }, 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  });

  // Text-To-Speech for target translation
  ttsBtn.addEventListener('click', () => {
    const text = targetText.value;
    const targetLang = targetLangSelect.value;
    
    if (!text) return;

    // Check if SpeechSynthesis is supported
    if (!('speechSynthesis' in window)) {
      alert('Text-to-speech is not supported in this browser.');
      return;
    }

    // Cancel any active speech first
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Resolve standard locale code or default to en-US
    utterance.lang = localeMapping[targetLang] || 'en-US';
    
    // Optional aesthetic feedback during speech
    ttsBtn.classList.add('speech-active');
    utterance.onend = () => {
      ttsBtn.classList.remove('speech-active');
    };
    utterance.onerror = () => {
      ttsBtn.classList.remove('speech-active');
    };

    window.speechSynthesis.speak(utterance);
  });

  // Enable/disable helper buttons based on text states
  function updateActionButtonsState() {
    const hasSource = sourceText.value.trim().length > 0;
    const hasTranslation = targetText.value.trim().length > 0;

    copyBtn.disabled = !hasTranslation;
    ttsBtn.disabled = !hasTranslation;
    translateBtn.disabled = !hasSource || isTranslating;
  }

  // Core API integration logic
  async function performTranslation() {
    const text = sourceText.value.trim();
    const sourceLang = sourceLangSelect.value;
    const targetLang = targetLangSelect.value;

    if (!text) return;
    if (isTranslating) return;

    // Start UI loading state
    isTranslating = true;
    loader.classList.remove('hidden');
    updateActionButtonsState();

    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLang}|${targetLang}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error('API server returned an error');
      }

      const data = await response.json();
      
      if (data.responseStatus === 200) {
        targetText.value = data.responseData.translatedText;
      } else {
        // Handle API level error or quota issues
        throw new Error(data.responseDetails || 'Translation failed');
      }
    } catch (error) {
      console.error('Translation error:', error);
      targetText.value = `⚠️ Error: Could not retrieve translation. (${error.message})`;
    } finally {
      // End UI loading state
      isTranslating = false;
      loader.classList.add('hidden');
      updateActionButtonsState();
    }
  }
});
