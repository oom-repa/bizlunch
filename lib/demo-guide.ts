// Text stránky „O tomto demu“ (app/o-demu/page.tsx). Stejný obsah je v README v sekci „Demo“ – při změně upravit obojí.

export const DEMO_PURPOSE = [
  "Pracovní oběd je uzavřený klub pracovních obědů. Do klubu se vstupuje přihláškou, kterou schvaluje kurátor.",
  "Kurátor z členů ručně skládá stoly šesti až osmi lidí na jedno téma (první téma: IT ve zdravotnictví) a posílá pozvánky; členové potvrdí účast a po obědě se navzájem ohodnotí.",
  "Pravidlo klubu: oběd je na seznámení, ne na prodej. Kdo prodává, dostane nahlášení a kurátor ho přestane zvát.",
];

export const DEMO_ROLES: { role: string; login: string; what: string }[] = [
  { role: "Zájemkyně", login: "zajemce.jana", what: "ještě není členkou; vyplní přihlášku a čeká na schválení" },
  { role: "Člen", login: "clen.petr", what: "dostává pozvánky ke stolu, potvrzuje účast, vidí kontakty a hodnotí po obědě" },
  { role: "Kurátor", login: "kurator.marek", what: "schvaluje přihlášky, skládá stoly a posílá pozvánky" },
  { role: "Provozovatel", login: "provozovatel", what: "nahlášení, blokování, čísla klubu, přegenerování dema; smí i vše jako kurátor" },
];

export const DEMO_WORKS = [
  "Přihláška do klubu a její schválení nebo odmítnutí kurátorem.",
  "Sestavení stolu (téma, termín, místo, 4–8 míst) z přijatých členů a rozeslání pozvánek v aplikaci.",
  "Potvrzení nebo odmítnutí pozvánky; po potvrzení se ukáže restaurace a kontakty na všechny u stolu.",
  "Hodnocení po obědě (palec, „snažil/a se mi něco prodat“). Dvě nahlášení prodeje = štítek na profilu a člena nejde pozvat.",
  "Nahlášení profilu nebo stolu, blokování a odblokování, čísla klubu v administraci.",
  "Stránka Členství s tlačítkem „Mám zájem o členství“ (zájem se ukládá a provozovatel ho vidí).",
  "Tlačítko Zpětná vazba vpravo dole a dvě otázky po proběhlém obědě.",
  "Tlačítko „Přegenerovat demo data“ (tady dole a v Adminu) vrátí demo do výchozího stavu s daty od dneška.",
];

export const DEMO_SIMULATED = [
  "Ukázkoví členové (Alena, Cecílie, Hynek a další) se nepřihlašují; jejich přihlášky, potvrzení a hodnocení jsou předpřipravená. Pozvánky jim zůstanou ve stavu „pozván/a“.",
  "Pozvánky a oznámení chodí jen v aplikaci, žádné e-maily ani SMS.",
  "Členství se nedá zaplatit, je tu jen tlačítko zájmu. Cena se ukáže, až ji provozovatel nastaví.",
  "Rezervace restaurace se nedělá; místo je jen text, který vyplní kurátor.",
  "Demo kurátor a demo provozovatel smí měnit jen ukázková data. Registrace nových účtů je jen pro pozvané e-maily.",
  "Data v demu jsou vymyšlená.",
];

export const DEMO_STEPS = [
  "Přihlaste se jako zájemkyně Jana a odešlete přihlášku do klubu.",
  "Přihlaste se jako kurátor Marek: přijměte Janinu přihlášku, sestavte stůl na téma IT ve zdravotnictví a pozvěte Janu a Petra.",
  "Přihlaste se jako člen Petr: v Mém klubu potvrďte pozvánku. V detailu stolu se ukáže restaurace a kontakty.",
  "Petr: v Mých obědech otevřete proběhlý stůl a ohodnoťte účastníky. Když u Hynka zaškrtnete „snažil se mi něco prodat“, dostane štítek a kurátor ho už nemůže pozvat.",
  "Přihlaste se jako provozovatel: v Adminu uvidíte nahlášení, čísla klubu a zájem o členství. Na konci klikněte na „Přegenerovat demo data“, ať je demo připravené pro dalšího.",
];
