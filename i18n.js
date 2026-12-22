"use strict";
(function attach(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RF983I18n = api;
})(typeof globalThis === "object" ? globalThis : this, function buildI18n() {
  const messages = {
    en: {
      nav_listen:"Listen",nav_schedule:"Schedule",nav_news:"Malayalam news",nav_about:"About",nav_sound:"Our sound",nav_tune:"Tune in",install_app:"Install app",
      hero_eyebrow:"INDEPENDENT RADIO · ALWAYS CURIOUS",hero_title_one:"Your world.",hero_title_two:"Your sound.",hero_intro:"One station. Many languages. Music that moves you, and Malayalam news that keeps you connected.",hero_listen:"Listen to RF983",hero_about:"Get to know us",
      listen_title_one:"Press play.",listen_title_two:"Feel connected.",listen_intro:"Wherever you are, take a little piece of the world with you.",player_one_stream:"One station. One continuous stream.",player_note:"The player activates when a confirmed public stream URL is configured. Live status is shown only when its public API endpoint is configured.",
      intro_kicker:"A LITTLE RF983 PREVIEW",intro_title:"Meet the sound of RF983.",intro_description:"Listen to our station introduction. This is a separate preview, not the live radio stream.",intro_play:"PLAY INTRO",intro_policy:"One-time playback · No autoplay · No repeat",
      about_title_one:"Different voices.",about_title_two:"One shared space.",about_description:"RF983 Radio is built around a simple idea: great music travels across borders, languages and generations. We bring a world of sound together, with Malayalam news as a dedicated part of the day.",
      sound_title_one:"A little bit of",sound_title_two:"everywhere.",music_title:"Music without borders.",news_card_title:"News in Malayalam.",community_title:"Made to bring us closer.",
      schedule_title_one:"Made for every",schedule_title_two:"part of your day.",schedule_empty:"The programme schedule is not connected yet.",
      news_title_one:"Stay close to",news_title_two:"what matters.",news_empty:"Malayalam news updates are not connected yet.",footer_tagline:"Your World. Your Sound."
    },
    ml: {
      nav_listen:"കേൾക്കാം",nav_schedule:"പരിപാടികൾ",nav_news:"മലയാളം വാർത്തകൾ",nav_about:"ഞങ്ങളെക്കുറിച്ച്",nav_sound:"ഞങ്ങളുടെ ശബ്ദം",nav_tune:"കേൾക്കൂ",install_app:"ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക",
      hero_eyebrow:"സ്വതന്ത്ര റേഡിയോ · എന്നും പുതുമയോടെ",hero_title_one:"നിങ്ങളുടെ ലോകം.",hero_title_two:"നിങ്ങളുടെ ശബ്ദം.",hero_intro:"ഒരു സ്റ്റേഷൻ. നിരവധി ഭാഷകൾ. മനസ്സിനെ തൊടുന്ന സംഗീതവും നിങ്ങളെ ബന്ധിപ്പിക്കുന്ന മലയാളം വാർത്തകളും.",hero_listen:"RF983 കേൾക്കാം",hero_about:"ഞങ്ങളെ അറിയാം",
      listen_title_one:"പ്ലേ അമർത്തൂ.",listen_title_two:"ഒന്നിച്ചാകൂ.",listen_intro:"നിങ്ങൾ എവിടെയായാലും ലോകത്തിന്റെ ഒരു ചെറിയ ഭാഗം നിങ്ങളോടൊപ്പം കൊണ്ടുപോകൂ.",player_one_stream:"ഒരു സ്റ്റേഷൻ. ഒരൊറ്റ തുടർച്ചയായ സംപ്രേഷണം.",player_note:"സ്ഥിരീകരിച്ച പൊതുസ്ട്രീം വിലാസം ക്രമീകരിച്ചാൽ പ്ലെയർ പ്രവർത്തിക്കും. പൊതുവായ API വിലാസം ക്രമീകരിച്ചാൽ മാത്രമേ തത്സമയ നില കാണിക്കൂ.",
      intro_kicker:"RF983-ന്റെ ചെറിയ പരിചയം",intro_title:"RF983-ന്റെ ശബ്ദം പരിചയപ്പെടാം.",intro_description:"ഞങ്ങളുടെ സ്റ്റേഷൻ പരിചയം കേൾക്കൂ. ഇത് തത്സമയ റേഡിയോ സ്ട്രീമിൽ നിന്ന് വേറിട്ട ഒരു പ്രിവ്യൂ ആണ്.",intro_play:"പരിചയം കേൾക്കൂ",intro_policy:"ഒരിക്കൽ മാത്രം · ഓട്ടോപ്ലേ ഇല്ല · ആവർത്തനമില്ല",
      about_title_one:"വ്യത്യസ്ത ശബ്ദങ്ങൾ.",about_title_two:"ഒരൊറ്റ ഇടം.",about_description:"അതിർത്തികളും ഭാഷകളും തലമുറകളും കടന്ന് മികച്ച സംഗീതം സഞ്ചരിക്കുന്നു എന്ന ലളിതമായ ആശയത്തിലാണ് RF983 റേഡിയോ രൂപപ്പെട്ടത്. ലോകത്തിന്റെ സംഗീതത്തെ ഒരുമിപ്പിക്കുമ്പോൾ മലയാളം വാർത്തകൾക്കും ദിവസത്തിൽ പ്രത്യേക ഇടം നൽകുന്നു.",
      sound_title_one:"ലോകത്തിന്റെ",sound_title_two:"എല്ലാ നിറങ്ങളും.",music_title:"അതിർത്തികളില്ലാത്ത സംഗീതം.",news_card_title:"മലയാളത്തിൽ വാർത്തകൾ.",community_title:"നമ്മെ കൂടുതൽ അടുപ്പിക്കാൻ.",
      schedule_title_one:"ദിവസത്തിലെ ഓരോ",schedule_title_two:"നിമിഷത്തിനും.",schedule_empty:"പരിപാടികളുടെ പട്ടിക ഇതുവരെ ബന്ധിപ്പിച്ചിട്ടില്ല.",
      news_title_one:"പ്രധാന കാര്യങ്ങളോട്",news_title_two:"അടുത്തിരിക്കൂ.",news_empty:"മലയാളം വാർത്താ അപ്ഡേറ്റുകൾ ഇതുവരെ ബന്ധിപ്പിച്ചിട്ടില്ല.",footer_tagline:"നിങ്ങളുടെ ലോകം. നിങ്ങളുടെ ശബ്ദം."
    }
  };
  function create(doc) {
    if (!doc || !doc.documentElement) throw new TypeError("a document is required");
    let language = "en";
    function t(key) { return messages[language][key] || messages.en[key] || key; }
    function apply() {
      doc.documentElement.lang = language;
      doc.querySelectorAll("[data-i18n]").forEach(node => {
        const key = node.getAttribute("data-i18n");
        if (messages[language][key]) node.textContent = messages[language][key];
      });
      const toggle = doc.getElementById("language-toggle");
      if (toggle) {
        toggle.textContent = language === "en" ? "മലയാളം" : "English";
        toggle.setAttribute("aria-label", language === "en" ? "Switch website language to Malayalam" : "Switch website language to English");
        toggle.setAttribute("aria-pressed", String(language === "ml"));
      }
      doc.title = language === "en" ? "RF983 Radio — Your World. Your Sound." : "RF983 റേഡിയോ — നിങ്ങളുടെ ലോകം. നിങ്ങളുടെ ശബ്ദം.";
      const meta = doc.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute("content", language === "en"
        ? "RF983 Radio — Your World. Your Sound. A home for music across languages and Malayalam news."
        : "RF983 റേഡിയോ — വിവിധ ഭാഷകളിലെ സംഗീതത്തിനും മലയാളം വാർത്തകൾക്കും ഒരിടം.");
    }
    function setLanguage(next) {
      if (next !== "en" && next !== "ml") return language;
      language = next; apply(); return language;
    }
    return { t, setLanguage, toggle() { return setLanguage(language === "en" ? "ml" : "en"); }, get language() { return language; }, apply };
  }
  return { create, messages };
});
