import { frenchCoreMessages } from "./i18n-fr-core.js";
import { frenchEpubMessages } from "./i18n-fr-epub.js";
import { englishCoreMessages } from "./i18n-en-core.js";
import { englishEpubMessages } from "./i18n-en-epub.js";
import { savedMessages } from "./i18n-saved-messages.js";
import { previewMessages } from "./i18n-preview-messages.js";
import { designMessages } from "./i18n-design-messages.js";
import { galleryMessages } from "./i18n-gallery-messages.js";
import { epubDownloadMessages } from "./i18n-epub-download-messages.js";

export const messages = {
  fr: { ...frenchCoreMessages, ...frenchEpubMessages, ...savedMessages.fr, ...previewMessages.fr, ...designMessages.fr, ...galleryMessages.fr, ...epubDownloadMessages.fr },
  en: { ...englishCoreMessages, ...englishEpubMessages, ...savedMessages.en, ...previewMessages.en, ...designMessages.en, ...galleryMessages.en, ...epubDownloadMessages.en },
};
