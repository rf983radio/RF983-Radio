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
      news_title_one:"Stay close to",news_title_two:"what matters.",news_empty:"Malayalam news updates are not connected yet.",footer_tagline:"Your World. Your Sound.",
      hero_foot_open_frequency:"AN OPEN FREQUENCY",hero_foot_everyone:"EST. FOR EVERYONE",art_on_air:"ON AIR",art_spirit:"IN SPIRIT",art_note_top:"SOUND HAS NO BORDERS",art_note_bottom:"TUNE INTO POSSIBILITY ↗",scroll_explore:"SCROLL TO EXPLORE ↓",sound_kicker:"THE SOUND OF RF983",visual_tag:"RF983 / LIVE SOUND",station_unknown:"STATION STATUS UNKNOWN",track_default:"Your next favourite sound.",track_waiting:"Now-playing information will appear when the public status feed is connected.",play_stream:"Play RF983 Radio",play_coming:"STREAM COMING SOON",intro_message:"Press play whenever you want to hear the RF983 introduction.",about_kicker:"A FREQUENCY FOR EVERYONE",manifesto_link:"Explore what we stand for",manifesto_good_music:"GOOD MUSIC",manifesto_good_stories:"GOOD STORIES",manifesto_good_company:"GOOD COMPANY",sound_section_kicker:"MORE THAN A PLAYLIST",sound_section_intro:"Our programming is designed to move naturally between cultures, moods and moments.",music_description:"Multilingual music, different eras and sounds from around the world, brought together in one stream.",news_description:"A dedicated Malayalam-language news experience to help you stay informed and connected.",community_description:"A welcoming space for listeners, stories, discoveries and the sounds we share.",schedule_kicker:"WHAT'S ON RF983",schedule_intro:"Explore the station's published programme times, shown in India Standard Time.",schedule_footnote:"Times are displayed in Asia/Kolkata. Only enabled programmes appear here.",news_kicker:"NEWS IN മലയാളം",news_intro:"Scheduled Malayalam news updates from RF983 Radio.",news_footnote:"This list shows scheduled news metadata, not a live news article or verified news bulletin.",updates_kicker:"STAY IN THE LOOP",updates_title_one:"Good things",updates_title_two:"are tuning in.",updates_description:"We're getting the station ready. More programming and listening updates will appear here.",updates_stamp_one:"COMING",updates_stamp_two:"INTO",updates_stamp_three:"FOCUS",updates_stamp_tagline:"YOUR WORLD. YOUR SOUND.",back_to_top:"BACK TO TOP ↑"
    },
    ml: {
      nav_listen:"കേൾക്കാം",nav_schedule:"പരിപാടികൾ",nav_news:"മലയാളം വാർത്തകൾ",nav_about:"ഞങ്ങളെക്കുറിച്ച്",nav_sound:"ഞങ്ങളുടെ ശബ്ദം",nav_tune:"കേൾക്കൂ",install_app:"ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക",
      hero_eyebrow:"സ്വതന്ത്ര റേഡിയോ · എന്നും പുതുമയോടെ",hero_title_one:"നിങ്ങളുടെ ലോകം.",hero_title_two:"നിങ്ങളുടെ ശബ്ദം.",hero_intro:"ഒരു സ്റ്റേഷൻ. നിരവധി ഭാഷകൾ. മനസ്സിനെ തൊടുന്ന സംഗീതവും നിങ്ങളെ ബന്ധിപ്പിക്കുന്ന മലയാളം വാർത്തകളും.",hero_listen:"RF983 കേൾക്കാം",hero_about:"ഞങ്ങളെ അറിയാം",
      listen_title_one:"പ്ലേ അമർത്തൂ.",listen_title_two:"ഒന്നിച്ചാകൂ.",listen_intro:"നിങ്ങൾ എവിടെയായാലും ലോകത്തിന്റെ ഒരു ചെറിയ ഭാഗം നിങ്ങളോടൊപ്പം കൊണ്ടുപോകൂ.",player_one_stream:"ഒരു സ്റ്റേഷൻ. ഒരൊറ്റ തുടർച്ചയായ സംപ്രേഷണം.",player_note:"സ്ഥിരീകരിച്ച പൊതുസ്ട്രീം വിലാസം ക്രമീകരിച്ചാൽ പ്ലെയർ പ്രവർത്തിക്കും. പൊതുവായ API വിലാസം ക്രമീകരിച്ചാൽ മാത്രമേ തത്സമയ നില കാണിക്കൂ.",
      intro_kicker:"RF983-ന്റെ ചെറിയ പരിചയം",intro_title:"RF983-ന്റെ ശബ്ദം പരിചയപ്പെടാം.",intro_description:"ഞങ്ങളുടെ സ്റ്റേഷൻ പരിചയം കേൾക്കൂ. ഇത് തത്സമയ റേഡിയോ സ്ട്രീമിൽ നിന്ന് വേറിട്ട ഒരു പ്രിവ്യൂ ആണ്.",intro_play:"പരിചയം കേൾക്കൂ",intro_policy:"ഒരിക്കൽ മാത്രം · ഓട്ടോപ്ലേ ഇല്ല · ആവർത്തനമില്ല",
      about_title_one:"വ്യത്യസ്ത ശബ്ദങ്ങൾ.",about_title_two:"ഒരൊറ്റ ഇടം.",about_description:"അതിർത്തികളും ഭാഷകളും തലമുറകളും കടന്ന് മികച്ച സംഗീതം സഞ്ചരിക്കുന്നു എന്ന ലളിതമായ ആശയത്തിലാണ് RF983 റേഡിയോ രൂപപ്പെട്ടത്. ലോകത്തിന്റെ സംഗീതത്തെ ഒരുമിപ്പിക്കുമ്പോൾ മലയാളം വാർത്തകൾക്കും ദിവസത്തിൽ പ്രത്യേക ഇടം നൽകുന്നു.",
      sound_title_one:"ലോകത്തിന്റെ",sound_title_two:"എല്ലാ നിറങ്ങളും.",music_title:"അതിർത്തികളില്ലാത്ത സംഗീതം.",news_card_title:"മലയാളത്തിൽ വാർത്തകൾ.",community_title:"നമ്മെ കൂടുതൽ അടുപ്പിക്കാൻ.",
      schedule_title_one:"ദിവസത്തിലെ ഓരോ",schedule_title_two:"നിമിഷത്തിനും.",schedule_empty:"പരിപാടികളുടെ പട്ടിക ഇതുവരെ ബന്ധിപ്പിച്ചിട്ടില്ല.",
      news_title_one:"പ്രധാന കാര്യങ്ങളോട്",news_title_two:"അടുത്തിരിക്കൂ.",news_empty:"മലയാളം വാർത്താ അപ്ഡേറ്റുകൾ ഇതുവരെ ബന്ധിപ്പിച്ചിട്ടില്ല.",footer_tagline:"നിങ്ങളുടെ ലോകം. നിങ്ങളുടെ ശബ്ദം.",
      hero_foot_open_frequency:"തുറന്ന ഒരു തരംഗം",hero_foot_everyone:"എല്ലാവർക്കുമായി",art_on_air:"ഓൺ എയർ",art_spirit:"ആത്മാവിൽ",art_note_top:"ശബ്ദത്തിന് അതിരുകളില്ല",art_note_bottom:"പുതിയ സാധ്യതകളിലേക്ക് ↗",scroll_explore:"കൂടുതൽ അറിയാൻ താഴേക്ക് ↓",sound_kicker:"RF983-ന്റെ ശബ്ദം",visual_tag:"RF983 / തത്സമയ സംഗീതം",station_unknown:"സ്റ്റേഷന്റെ നില ലഭ്യമല്ല",track_default:"നിങ്ങളുടെ അടുത്ത പ്രിയപ്പെട്ട ശബ്ദം.",track_waiting:"പൊതു സ്റ്റാറ്റസ് ഫീഡ് ബന്ധിപ്പിക്കുമ്പോൾ ഇപ്പോൾ പ്ലേ ചെയ്യുന്ന വിവരം ലഭ്യമാകും.",play_stream:"RF983 റേഡിയോ പ്ലേ ചെയ്യുക",play_coming:"സ്ട്രീം ഉടൻ ലഭ്യമാകും",intro_message:"RF983-ന്റെ പരിചയം കേൾക്കാൻ തയ്യാറാകുമ്പോൾ പ്ലേ അമർത്തൂ.",about_kicker:"എല്ലാവർക്കുമുള്ള ഒരു തരംഗം",manifesto_link:"ഞങ്ങളുടെ ആശയങ്ങൾ അറിയാം",manifesto_good_music:"നല്ല സംഗീതം",manifesto_good_stories:"നല്ല കഥകൾ",manifesto_good_company:"നല്ല കൂട്ടായ്മ",sound_section_kicker:"പ്ലേലിസ്റ്റിനപ്പുറം",sound_section_intro:"സംസ്കാരങ്ങൾക്കും മനോഭാവങ്ങൾക്കും നിമിഷങ്ങൾക്കും ഇടയിൽ സ്വാഭാവികമായി സഞ്ചരിക്കുന്ന പരിപാടികളാണ് ഞങ്ങളുടേത്.",music_description:"വിവിധ ഭാഷകളിലെ സംഗീതവും കാലഘട്ടങ്ങളും ലോകത്തിന്റെ പല ഭാഗങ്ങളിലെ ശബ്ദങ്ങളും ഒരൊറ്റ സ്ട്രീമിൽ.",news_description:"അറിവോടെയും ബന്ധത്തോടെയും തുടരാൻ പ്രത്യേകമായി ഒരുക്കുന്ന മലയാളം വാർത്താ വിഭാഗം.",community_description:"ശ്രോതാക്കൾക്കും കഥകൾക്കും പുതിയ കണ്ടെത്തലുകൾക്കും പങ്കിടുന്ന ശബ്ദങ്ങൾക്കും സ്വാഗതമുള്ള ഇടം.",schedule_kicker:"RF983-ൽ എന്തൊക്കെയുണ്ട്",schedule_intro:"ഇന്ത്യൻ സ്റ്റാൻഡേർഡ് സമയത്തിലുള്ള പ്രസിദ്ധീകരിച്ച പരിപാടികളുടെ സമയക്രമം കാണൂ.",schedule_footnote:"സമയങ്ങൾ Asia/Kolkata പ്രകാരമാണ്. പ്രവർത്തനക്ഷമമാക്കിയ പരിപാടികൾ മാത്രമേ ഇവിടെ കാണിക്കൂ.",news_kicker:"മലയാളത്തിൽ വാർത്തകൾ",news_intro:"RF983 റേഡിയോയുടെ നിശ്ചയിച്ച മലയാളം വാർത്താ അപ്ഡേറ്റുകൾ.",news_footnote:"നിശ്ചയിച്ച വാർത്താ വിവരങ്ങളാണ് ഇവിടെ കാണിക്കുന്നത്; തത്സമയ ലേഖനമോ സ്ഥിരീകരിച്ച വാർത്താ ബുള്ളറ്റിനോ അല്ല.",updates_kicker:"പുതിയ വിവരങ്ങൾ അറിയൂ",updates_title_one:"നല്ല കാര്യങ്ങൾ",updates_title_two:"നിങ്ങളിലേക്ക് എത്തുന്നു.",updates_description:"സ്റ്റേഷൻ തയ്യാറാകുകയാണ്. കൂടുതൽ പരിപാടികളും കേൾവി വിവരങ്ങളും ഇവിടെ ലഭ്യമാകും.",updates_stamp_one:"വരുന്നു",updates_stamp_two:"പുതിയ",updates_stamp_three:"കാഴ്ചപ്പാടിലേക്ക്",updates_stamp_tagline:"നിങ്ങളുടെ ലോകം. നിങ്ങളുടെ ശബ്ദം.",back_to_top:"മുകളിലേക്ക് ↑"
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
