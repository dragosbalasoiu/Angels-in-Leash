import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { DEFAULT_RULES } from "./shared/notifications";
import { pageTextFields, type PageBlock } from "./shared/pageBlocks";
import { DEFAULT_TITLE_TEMPLATE } from "./shared/seo";
import { resolveTheme, themePresetV } from "./shared/theme";
import type { TranslatedTable } from "./shared/validators";

type TranslationPair = { ro: string; en: string };

async function saveTranslations(
  ctx: MutationCtx,
  table: TranslatedTable,
  docId: string,
  pairs: Array<[string, TranslationPair]>,
  now: string,
) {
  for (const [field, { ro, en }] of pairs) {
    if (!ro.trim() || !en.trim()) continue;
    await ctx.db.insert("translations", {
      table,
      docId,
      field,
      source: ro,
      text: en,
      edited: true,
      updatedAt: now,
    });
  }
}

function pairBlocks(roBlocks: PageBlock[], enBlocks: PageBlock[]): Array<[string, TranslationPair]> {
  const roFields = pageTextFields({ title: "x", blocks: roBlocks }).filter(([k]) => k.startsWith("blocks."));
  const enMap = new Map(
    pageTextFields({ title: "x", blocks: enBlocks })
      .filter(([k]) => k.startsWith("blocks."))
      .map(([k, val]) => [k, val ?? ""]),
  );
  const out: Array<[string, TranslationPair]> = [];
  for (const [key, roVal] of roFields) {
    const enVal = enMap.get(key);
    if (roVal && enVal) out.push([key, { ro: roVal, en: enVal }]);
  }
  return out;
}

function goldenBlocks(l: "ro" | "en"): PageBlock[] {
  const ro = l === "ro";
  return [
    {
      id: "intro",
      type: "heading",
      bg: "none",
      align: "left",
      level: "page",
      eyebrow: "Golden Retriever",
      text: ro ? "Moștenirea eleganței și a devotamentului" : "A Legacy of Elegance and Devotion",
      subtitle: ro
        ? "Respect pentru trecut. Viziune pentru viitor. Preserving Heritage. Creating the Future."
        : "Respect for the past. Vision for the future. Preserving Heritage. Creating the Future.",
    },
    {
      id: "istoric",
      type: "text",
      bg: "none",
      align: "left",
      body: ro
        ? `### Istoric\n\nGolden Retriever este una dintre cele mai apreciate rase canine din lume, cunoscută pentru frumusețea sa, inteligența remarcabilă și caracterul excepțional.\n\nOriginea rasei se află în Scoția secolului al XIX-lea, unde a fost dezvoltată de aristocratul scoțian **Lord Tweedmouth**, cu scopul de a crea un câine de aport superior pentru vânătoare. Prin combinarea unor rase precum Tweed Water Spaniel (astăzi dispărut), Retrieveri, Spanieli și Bloodhound, s-a obținut un câine cu un simț olfactiv excelent, o gură delicată pentru aport și o dorință extraordinară de a colabora cu omul.\n\nDe-a lungul timpului, Golden Retriever a depășit rolul de câine de vânătoare și a devenit un companion apreciat în întreaga lume, fiind folosit și ca animal de terapie, câine de asistență și partener în numeroase activități canine. Astăzi, Golden Retriever reprezintă echilibrul perfect între frumusețe, inteligență, sensibilitate și loialitate.\n\n### Cui i se potrivește\n\nElegant, blând și remarcabil de echilibrat, Golden Retriever este recunoscut pentru temperamentul său prietenos și răbdător — companionul ideal pentru familii cu copii, persoane active și iubitori ai naturii. Excelează în sporturi canine, activități în aer liber și terapie datorită empatiei și dorinței sale de a coopera.`
        : `### History of the Breed\n\nThe Golden Retriever is one of the most beloved dog breeds in the world, known for its beauty, remarkable intelligence, and exceptional temperament.\n\nThe breed’s origins lie in 19th-century Scotland, where it was developed by the Scottish aristocrat **Lord Tweedmouth** with the aim of creating a superior retriever for hunting. By crossbreeding breeds such as the Tweed Water Spaniel (now extinct), Retrievers, Spaniels, and Bloodhounds, a dog was produced with an excellent sense of smell, a gentle mouth for retrieving, and an extraordinary willingness to work with humans.\n\nOver time, the Golden Retriever has transcended its role as a hunting dog and has become a beloved companion worldwide, serving as a therapy dog, service dog, and partner in numerous canine activities. Today, the Golden Retriever represents the perfect balance of beauty, intelligence, sensitivity, and loyalty.\n\n### Who It’s Suited For\n\nElegant, gentle, and remarkably well-balanced, the Golden Retriever is known for its friendly and patient temperament — the ideal companion for families with children, active individuals, and nature lovers. They excel at dog sports, outdoor activities, and therapy work thanks to their empathy and willingness to cooperate.`,
    },
    {
      id: "temperament",
      type: "text",
      bg: "paper",
      align: "left",
      body: ro
        ? `### Tipuri de temperament — cheia unei alegeri potrivite\n\nLa **Angels in Leash**, acordăm o atenție deosebită evaluării temperamentului fiecărui pui încă din primele săptămâni de viață, pentru a face recomandări potrivite stilului de viață al fiecărei familii:\n\n- **Companionul calm** — echilibrat, afectuos și relaxat; ideal pentru familii cu copii, persoane aflate la primul câine și seniori.\n- **Exploratorul curios** — încrezător, inteligent și dornic să descopere lumea; excelent pentru persoane active, drumeții și sporturi.\n- **Atletul energic** — nivel ridicat de energie, adoră provocările fizice și mentale; ideal pentru sporturi canine și mult timp în aer liber.\n- **Sensibilul afectuos** — dezvoltă o legătură profundă cu familia și este foarte atent la emoțiile oamenilor.\n- **Liderul încrezător** — curajos, independent și sigur pe sine; potrivit pentru proprietari cu experiență și pasionați de dresaj.\n\n*Cea mai frumoasă potrivire nu este întâmplătoare. Este rezultatul experienței, al observației și al responsabilității.*`
        : `### Types of Temperament — The Key to Making the Right Choice\n\nAt **Angels in Leash**, we pay special attention to assessing each puppy’s temperament from the very first weeks of life so we can recommend the right match for your family’s lifestyle:\n\n- **The Calm Companion** — well-balanced, affectionate, and relaxed; ideal for families with children, first-time owners, and seniors.\n- **The Curious Explorer** — confident, intelligent, and eager to discover the world; great for active people, hiking, and sports.\n- **The Energetic Athlete** — high energy and loves physical and mental challenges; ideal for dog sports and outdoor living.\n- **The Affectionate Sensitive** — forms a deep bond with family and is very attuned to human emotions.\n- **The Confident Leader** — brave, independent, and self-assured; suited to experienced owners interested in training.\n\n*The best match isn’t a matter of chance. It’s the result of experience, observation, and responsibility.*`,
    },
    {
      id: "sanatate",
      type: "text",
      bg: "none",
      align: "left",
      body: ro
        ? `### Sănătatea este fundația excelenței\n\nFiecare exemplar destinat reproducerii este evaluat prin investigații specifice rasei și o analiză atentă a istoricului genetic:\n\n- **Displazie de șold (HD)** & **Displazie de cot (ED)** — radiografie oficială FCI, OFA, ECVDI sau BVA\n- **Examen oftalmologic anual** — cataractă ereditară, PRA și alte afecțiuni oculare ereditare\n- **Evaluare cardiologică** înainte de reproducție — auscultație și ecocardiografie Doppler\n- **Testare genetică ADN** — PRA1, PRA2, GR-PRA, Ichthyosis (ICT-A), Neuronal Ceroid Lipofuscinosis (NCL), Muscular Dystrophy (MD), Degenerative Myelopathy (DM)\n- **Selecție** — temperament echilibrat, dentiție corectă și drept de reproducție dobândit în competițiile canine organizate de FCI.`
        : `### Health is the Foundation of Excellence\n\nEvery dog intended for breeding is evaluated through breed-specific tests and a careful analysis of its genetic history:\n\n- **Hip dysplasia (HD)** & **Elbow dysplasia (ED)** — official FCI, OFA, ECVDI, or BVA X-ray\n- **Annual ophthalmological examination** — hereditary cataracts, PRA, and other hereditary eye conditions\n- **Cardiological evaluation** prior to breeding — auscultation and Doppler echocardiography\n- **DNA genetic testing** — PRA1, PRA2, GR-PRA, Ichthyosis (ICT-A), Neuronal Ceroid Lipofuscinosis (NCL), Muscular Dystrophy (MD), Degenerative Myelopathy (DM)\n- **Selection** — balanced temperament, correct dentition, and breeding rights earned in FCI-organized dog shows.`,
    },
    {
      id: "mituri",
      type: "faq",
      bg: "moss-light",
      align: "left",
      eyebrow: ro ? "Mituri și realitate" : "Myths and Reality",
      title: ro ? "Golden Retriever — mituri frecvente" : "Golden Retriever — common myths",
      items: ro
        ? [
            {
              q: "Mit: Golden Retriever nu are nevoie de dresaj, pentru că este bun din fire.",
              a: "Realitate: Este inteligent și dornic să învețe, însă are nevoie de educație consecventă, socializare și stimulare mentală pentru a-și valorifica potențialul.",
            },
            {
              q: "Mit: Este un câine potrivit pentru oricine.",
              a: "Realitate: Este o rasă activă, care are nevoie de mișcare zilnică, timp petrecut alături de familie și implicare din partea proprietarului.",
            },
            {
              q: "Mit: Toți Golden Retrieverii sunt identici.",
              a: "Realitate: Calitatea genetică, selecția responsabilă și liniile de sânge influențează sănătatea, temperamentul și conformația fiecărui câine.",
            },
            {
              q: "Mitul cel mai important: „Un pedigree garantează un câine perfect.”",
              a: "Realitate: Pedigree-ul certifică originea, însă adevărata calitate vine din selecție responsabilă, teste de sănătate, temperament, socializare și dedicarea crescătorului.",
            },
          ]
        : [
            {
              q: "Myth: Golden Retrievers don’t need training because they’re naturally good dogs.",
              a: "Reality: They are intelligent and eager to learn, but need consistent training, socialization, and mental stimulation to reach their full potential.",
            },
            {
              q: "Myth: It’s a dog suitable for anyone.",
              a: "Reality: It is an active breed that needs daily exercise, quality time with the family, and owner involvement.",
            },
            {
              q: "Myth: All Golden Retrievers are identical.",
              a: "Fact: Genetic quality, responsible breeding, and bloodlines influence each dog’s health, temperament, and conformation.",
            },
            {
              q: "The Most Important Myth: “A pedigree guarantees a perfect dog.”",
              a: "Fact: A pedigree certifies origin, while true quality comes from responsible breeding, health testing, temperament, socialization, and breeder dedication.",
            },
          ],
    },
  ];
}

function poodleBlocks(l: "ro" | "en"): PageBlock[] {
  const ro = l === "ro";
  return [
    {
      id: "intro",
      type: "heading",
      bg: "none",
      align: "left",
      level: "page",
      eyebrow: "Toy Poodle",
      text: ro ? "Eleganță, inteligență și rafinament" : "Elegance, Intelligence, and Refinement",
      subtitle: ro
        ? "Una dintre cele mai inteligente și versatile rase canine, într-un format delicat și devotat."
        : "One of the most intelligent and versatile dog breeds, in an elegant and deeply devoted format.",
    },
    {
      id: "istoric",
      type: "text",
      bg: "none",
      align: "left",
      body: ro
        ? `### Istoric\n\nPoodle este una dintre cele mai vechi și inteligente rase canine, cu o istorie bogată în Europa. Deși astăzi este asociat cu eleganța și rafinamentul, originile sale sunt legate de activități practice: a fost selecționat ca și câine de aport din apă, apreciat pentru inteligență, capacitatea de lucru și rezistența fizică.\n\nNumele său provine din germanul „Pudel”, asociat cu acțiunea de a se juca în apă, iar rasa a devenit ulterior extrem de populară în Franța, unde a fost perfecționată și transformată într-un simbol al eleganței. Varietatea **Toy Poodle** păstrează toate calitățile intelectuale și temperamentale ale rasei într-un format de dimensiuni reduse.\n\n### Cui i se potrivește\n\nToy Poodle este alegerea ideală pentru persoanele care locuiesc atât în apartament, cât și la casă și își doresc un companion activ, atent și profund atașat de familie. Blana sa cu năpârlire redusă îl face o opțiune apreciată și de persoane sensibile la părul de câine (deși nicio rasă nu este 100% hipoalergenică).`
        : `### History of the Breed\n\nThe Poodle is one of the oldest and most intelligent dog breeds, with a rich history in Europe. Although today it is associated with elegance and refinement, its origins are linked to practical work: bred as a water retriever prized for intelligence, working ability, and physical endurance.\n\nIts name derives from the German word “Pudel,” associated with playing in water, and the breed later became hugely popular in France, where it was refined into a symbol of elegance. The **Toy Poodle** retains all of the breed’s intellectual and temperamental qualities in a compact size.\n\n### Who It’s Suited For\n\nThe Toy Poodle is ideal for both apartment and house living for people who want an active, attentive, and deeply devoted family companion. Its low-shedding coat makes it popular with people sensitive to dog hair, though no breed can be guaranteed completely hypoallergenic.`,
    },
    {
      id: "temperament",
      type: "text",
      bg: "paper",
      align: "left",
      body: ro
        ? `### Tipuri de temperament\n\nEvaluăm atent fiecare pui încă din primele săptămâni de viață pentru a recomanda potrivirea optimă:\n\n- **Companionul calm** — echilibrat, afectuos și relaxat; ideal pentru familii cu copii, primul câine și seniori.\n- **Exploratorul curios** — încrezător, inteligent și dornic să învețe; excelent pentru dresaj și activități interactive.\n- **Atletul energic** — energie ridicată, adoră provocările fizice și mentale și sporturile canine.\n- **Sensibilul afectuos** — conexiune emoțională puternică, atent la emoțiile familiei.\n- **Liderul încrezător** — curajos și independent; ideal pentru proprietari consecvenți, interesați de dresaj.`
        : `### Types of Temperament\n\nWe carefully assess each puppy from the first weeks of life to recommend the ideal match:\n\n- **The Calm Companion** — well-balanced, affectionate, and relaxed; ideal for families, first-time owners, and seniors.\n- **The Curious Explorer** — confident, intelligent, and eager to learn; excels in training and interactive activities.\n- **The Energetic Athlete** — high energy, loves mental and physical challenges and dog sports.\n- **The Affectionate Sensitive** — deep emotional bond, attuned to people’s feelings.\n- **The Confident Leader** — brave and independent; best for consistent owners interested in training.`,
    },
    {
      id: "sanatate",
      type: "text",
      bg: "none",
      align: "left",
      body: ro
        ? `### Sănătatea este fundația excelenței\n\nEvaluări obligatorii înainte de reproducție:\n\n- **Oftalmologie** (examen anual) — PRA, cataractă ereditară și alte afecțiuni retiniene\n- **Ortopedie** — evaluare pentru **luxația patelară** (esențială la rasele de talie mică) și evaluarea articulațiilor\n- **Testare genetică ADN** — PRA-prcd, Progressive Retinal Atrophy, Von Willebrand Disease Type I (vWD1), Neonatal Encephalopathy with Seizures (NEWS), Degenerative Myelopathy (DM), Osteogenesis Imperfecta\n- **Alte criterii** — dentiție și ocluzie corectă, evaluarea temperamentului, sănătatea pielii și a blănii, și drept de reproducție dobândit în competițiile FCI.`
        : `### Health is the Foundation of Excellence\n\nMandatory pre-breeding evaluations:\n\n- **Ophthalmology** (annual exam) — PRA, hereditary cataracts, and other retinal disorders\n- **Orthopedics** — evaluation for **patellar luxation** (vital in small breeds) and joint evaluation\n- **DNA Genetic Testing** — PRA-prcd, Progressive Retinal Atrophy, Von Willebrand Disease Type I (vWD1), Neonatal Encephalopathy with Seizures (NEWS), Degenerative Myelopathy (DM), Osteogenesis Imperfecta\n- **Additional criteria** — correct dentition and bite, temperament evaluation, skin and coat health, and breeding rights earned in FCI-organized shows.`,
    },
    {
      id: "mituri",
      type: "faq",
      bg: "moss-light",
      align: "left",
      eyebrow: ro ? "Mituri și realitate" : "Myths and Reality",
      title: ro ? "Toy Poodle — mituri frecvente" : "Toy Poodle — common myths",
      items: ro
        ? [
            {
              q: "Mit: Poodle este doar un câine de salon.",
              a: "Realitate: Este una dintre cele mai inteligente și versatile rase, selecționată inițial ca retriever de apă, și excelează în dresaj și sporturi canine.",
            },
            {
              q: "Mit: Toy Poodle este fragil și delicat.",
              a: "Realitate: Deși este de talie mică, este energic, rezistent și surprinzător de atletic atunci când provine din linii sănătoase.",
            },
            {
              q: "Mit: Nu lasă deloc păr.",
              a: "Realitate: Are o blană cu năpârlire redusă, însă necesită îngrijire și toaletare regulată pentru a rămâne sănătoasă și frumoasă.",
            },
            {
              q: "Mitul cel mai important: „Un pedigree garantează un câine perfect.”",
              a: "Realitate: Pedigree-ul certifică originea, însă calitatea reală vine din selecția responsabilă, testele de sănătate, temperament și socializare.",
            },
          ]
        : [
            {
              q: "Myth: The Poodle is just a lap dog.",
              a: "Fact: It is one of the most intelligent and versatile breeds, originally bred as a water retriever, excelling at training and dog sports.",
            },
            {
              q: "Myth: The Toy Poodle is fragile and delicate.",
              a: "Fact: Despite its small size, it is energetic, hardy, and surprisingly athletic when bred from healthy bloodlines.",
            },
            {
              q: "Myth: It doesn’t shed at all.",
              a: "Fact: It has a low-shedding coat, but requires regular care and grooming to stay healthy and beautiful.",
            },
            {
              q: "The Most Important Myth: “A pedigree guarantees a perfect dog.”",
              a: "Fact: A pedigree certifies origin, while true quality comes from responsible breeding, health testing, temperament, and socialization.",
            },
          ],
    },
  ];
}

function chineseBlocks(l: "ro" | "en"): PageBlock[] {
  const ro = l === "ro";
  return [
    {
      id: "intro",
      type: "heading",
      bg: "none",
      align: "left",
      level: "page",
      eyebrow: "Chinese Crested Dog",
      text: ro ? "O rasă unică, cu o istorie fascinantă" : "A Unique Breed with a Fascinating History",
      subtitle: ro
        ? "Un companion exclusivist, elegant și profund devotat — în varietățile Hairless și Powder Puff."
        : "An exclusive, elegant, and deeply devoted companion — in both Hairless and Powder Puff varieties.",
    },
    {
      id: "istoric",
      type: "text",
      bg: "none",
      align: "left",
      body: ro
        ? `### Istoric\n\nChinese Crested este una dintre cele mai distinctive și fascinante rase canine, apreciată pentru aspectul său unic și personalitatea afectuoasă. Originea exactă este învăluită în mister, însă strămoșii săi provin din câini de talie mică transportați pe vase comerciale, apreciați pentru abilitatea de a controla rozătoarele.\n\nRasa a devenit cunoscută în special în China, unde câinii fără păr erau considerați animale de companie speciale, prețuiți pentru eleganță și apropierea față de oameni. Chinese Crested există în două varietăți: **Hairless** (fără păr) și **Powder Puff** (cu blană completă).\n\n### Cui i se potrivește\n\nSensibil, inteligent și plin de farmec, Chinese Crested dezvoltă o relație foarte apropiată cu familia sa și adoră să fie implicat în activitățile de zi cu zi. Este potrivit pentru persoanele care caută un companion exclusivist, elegant și profund devotat; se adaptează excelent vieții de apartament, fără a renunța la spiritul jucăuș și curios.`
        : `### History of the Breed\n\nThe Chinese Crested is one of the most distinctive and fascinating dog breeds, prized for its unique appearance and affectionate personality. Its ancestors are believed to have descended from small dogs transported on merchant ships to control rodent populations.\n\nThe breed became particularly well-known in China, where hairless dogs were treasured as special companions for their elegance and close bond with humans. The Chinese Crested comes in two varieties: **Hairless** and **Powder Puff** (with a full coat).\n\n### Who It’s Suited For\n\nSensitive, intelligent, and full of charm, the Chinese Crested forms a very close bond with its family and loves daily involvement. Well-suited for people seeking an exclusive, elegant, and deeply devoted companion; adapts wonderfully to apartment life while keeping its playful spirit.`,
    },
    {
      id: "temperament",
      type: "text",
      bg: "paper",
      align: "left",
      body: ro
        ? `### Tipuri de temperament\n\nLa **Angels in Leash**, observăm fiecare pui individual pentru o potrivire perfectă:\n\n- **Companionul calm** — echilibrat, afectuos și relaxat.\n- **Exploratorul curios** — încrezător, inteligent și dornic să învețe lucruri noi.\n- **Atletul energic** — energie ridicată, adoră provocările fizice și mentale.\n- **Sensibilul afectuos** — foarte atent la emoțiile oamenilor, caută permanent apropierea celor dragi.\n- **Liderul încrezător** — curajos și sigur pe sine, potrivit pentru proprietari consecvenți.`
        : `### Types of Temperament\n\nAt **Angels in Leash**, we observe each puppy individually for the ideal match:\n\n- **The Calm Companion** — well-balanced, affectionate, and relaxed.\n- **The Curious Explorer** — confident, intelligent, and eager to learn new things.\n- **The Energetic Athlete** — high energy, loves physical and mental challenges.\n- **The Affectionate Sensitive** — attuned to people’s emotions, constantly seeking closeness.\n- **The Confident Leader** — brave and self-assured, suited to consistent owners.`,
    },
    {
      id: "sanatate",
      type: "text",
      bg: "none",
      align: "left",
      body: ro
        ? `### Sănătatea este fundația excelenței\n\nEvaluări obligatorii înainte de reproducție:\n\n- **Oftalmologie (Examen ECVO)** — PRA, cataractă și alte boli oculare ereditare\n- **Ortopedie** — luxație patelară și displazie de șold (recomandată)\n- **Testare genetică ADN** — PRA-prcd, Progressive Retinal Atrophy, Primary Lens Luxation (PLL), Von Willebrand Disease (vWD), Genetic Diversity / COI\n- **Selecție** — drept de reproducție dobândit în competițiile canine organizate de FCI.`
        : `### Health is the Foundation of Excellence\n\nMandatory pre-breeding evaluations:\n\n- **Ophthalmology (ECVO Examination)** — PRA, cataracts, and other hereditary eye diseases\n- **Orthopedics** — patellar luxation and hip dysplasia (recommended)\n- **DNA Genetic Testing** — PRA-prcd, Progressive Retinal Atrophy, Primary Lens Luxation (PLL), Von Willebrand Disease (vWD), Genetic Diversity / COI\n- **Selection** — breeding rights earned in dog shows organized by the FCI.`,
    },
    {
      id: "mituri",
      type: "faq",
      bg: "moss-light",
      align: "left",
      eyebrow: ro ? "Mituri și realitate" : "Myths and Reality",
      title: ro ? "Chinese Crested — mituri frecvente" : "Chinese Crested — common myths",
      items: ro
        ? [
            {
              q: "Mit: Este un câine foarte sensibil și bolnăvicios.",
              a: "Realitate: Un Chinese Crested dintr-o crescătorie responsabilă este robust și sănătos. Îngrijirea pielii face parte din rutina normală.",
            },
            {
              q: "Mit: Este un câine timid.",
              a: "Realitate: Cu o socializare corespunzătoare, este curios, vesel, afectuos și foarte atașat de familia sa.",
            },
            {
              q: "Mit: Varianta fără păr nu are nevoie de îngrijire.",
              a: "Realitate: Lipsa blănii nu înseamnă lipsa întreținerii — pielea trebuie protejată și îngrijită corespător pentru a rămâne sănătoasă.",
            },
            {
              q: "Mitul cel mai important: „Un pedigree garantează un câine perfect.”",
              a: "Realitate: Pedigree-ul certifică originea, însă adevărata calitate vine din selecția responsabilă, testele de sănătate, temperament și socializare.",
            },
          ]
        : [
            {
              q: "Myth: It is a very sensitive and sickly dog.",
              a: "Fact: A Chinese Crested from a responsible breeder is robust and healthy. Proper skin care is simply part of normal grooming.",
            },
            {
              q: "Myth: It is a shy dog.",
              a: "Fact: With proper socialization, it is curious, cheerful, affectionate, and deeply attached to its family.",
            },
            {
              q: "Myth: The hairless variety requires no grooming.",
              a: "Fact: The lack of fur does not mean a lack of care — the skin must be properly protected and cared for to remain healthy.",
            },
            {
              q: "The Most Important Myth: “A pedigree guarantees a perfect dog.”",
              a: "Fact: A pedigree certifies origin, while true quality comes from responsible breeding, health testing, temperament, and socialization.",
            },
          ],
    },
  ];
}

function homeBlocks(l: "ro" | "en"): PageBlock[] {
  const ro = l === "ro";
  return [
    { id: "coperta", type: "coverPhoto", bg: "none", align: "center" },
    {
      id: "intro",
      type: "hero",
      bg: "none",
      align: "left",
      eyebrow: "Golden Retriever · Toy Poodle · Chinese Crested",
      title: ro ? "Unde excelența devine moștenire" : "Where excellence becomes legacy",
      subtitle: ro
        ? "Angels in Leash este o promisiune de excelență, o moștenire construită cu pasiune de peste 15 ani și un angajament față de fiecare câine și fiecare familie care ne acordă încrederea sa."
        : "Angels in Leash is a promise of excellence, a legacy built with passion for over 15 years, and a commitment to every dog and every family that places their trust in us.",
      buttonLabel: ro ? "Aplică pentru un pui" : "Apply for a puppy",
      buttonHref: "/rezervari",
      button2Label: ro ? "Descoperă rasele" : "Explore our breeds",
      button2Href: "/rase",
    },
    { id: "retele", type: "socials", bg: "none", align: "left", text: "" },
    {
      id: "poveste",
      type: "text",
      bg: "paper",
      align: "left",
      body: ro
        ? `Fiecare poveste de succes începe cu o pasiune. A noastră a început cu dragostea pentru câini.\n\n**Angels in Leash** s-a născut din dorința de a construi un loc în care excelența genetică, sănătatea, echilibrul comportamental și respectul profund pentru fiecare câine să fie valori fundamentale. De peste **15 ani**, fiecare generație este rezultatul unei selecții atente, iar toate exemplarele noastre sunt crescute într-un mediu în care bunăstarea, socializarea timpurie și dezvoltarea armonioasă sunt priorități absolute.\n\n*Pentru noi, fiecare familie care alege un pui Angels in Leash devine parte din povestea noastră.*`
        : `Every success story begins with a passion. Ours began with a love for dogs.\n\n**Angels in Leash** was born from the desire to build a place where genetic excellence, health, behavioral balance, and a deep respect for every dog are fundamental values. For over **15 years**, each generation has been the result of careful selection, and all of our dogs are raised in an environment where well-being, early socialization, and harmonious development are top priorities.\n\n*For us, every family that chooses an Angels in Leash puppy becomes part of our story.*`,
    },
    {
      id: "piloni-titlu",
      type: "heading",
      bg: "none",
      align: "left",
      eyebrow: ro ? "Standardul nostru" : "Our standard",
      text: ro ? "Păstrarea patrimoniului. Crearea viitorului." : "Preserving Heritage. Creating the Future.",
      subtitle: "",
    },
    {
      id: "piloni",
      type: "columns",
      bg: "none",
      align: "left",
      columns: [
        {
          title: ro ? "Sănătate" : "Health",
          body: ro
            ? "Evaluări oficiale specifice fiecărei rase (HD/ED, ECVO/oftalmologie, cardiologie și teste genetice ADN) înainte de fiecare reproducție."
            : "Official breed-specific evaluations (HD/ED, ECVO/ophthalmology, cardiology, and DNA genetic testing) prior to every breeding.",
        },
        {
          title: ro ? "Genetică" : "Genetics",
          body: ro
            ? "Analiză atentă a liniilor de sânge, a compatibilității și a coeficientului de consangvinizare pentru linii valoroase și longevive."
            : "Careful analysis of bloodlines, compatibility, and genetic diversity to preserve valuable, long-lived lines.",
        },
        {
          title: ro ? "Temperament" : "Temperament",
          body: ro
            ? "Stimulare neurologică timpurie, socializare controlată și evaluare individuală pentru potrivirea ideală cu stilul de viață al familiei."
            : "Early neurological stimulation, controlled socialization, and individual assessment for the ideal family match.",
        },
        {
          title: ro ? "Moștenire & Suport" : "Heritage & Support",
          body: ro
            ? "Creștem un număr limitat de cuiburi și rămânem alături de familiile noastre cu consiliere și suport pe toată durata vieții câinelui."
            : "We raise a limited number of litters and stand beside our families with guidance and support throughout the dog’s life.",
        },
      ],
    },
    {
      id: "preturi-nota",
      type: "text",
      bg: "none",
      align: "left",
      body: ro
        ? `Un pui Angels in Leash reprezintă rezultatul a ani de experiență, selecție genetică atentă, planificare responsabilă și dedicare necondiționată pentru sănătatea și bunăstarea fiecărui câine.\n\nNu stabilim un preț unic pentru toți cățelușii. Prețul fiecărui cățeluș poate varia în funcție de pedigree, calitățile individuale, realizările părinților, destinația puiului (companie, expoziții sau reproducție) și disponibilitatea din cadrul fiecărui cuib.\n\n**Prețurile încep de la 1.500 €, în funcție de rasă, pedigree și destinația puiului.**`
        : `An Angels in Leash puppy is the result of years of experience, careful genetic selection, responsible planning, and unconditional dedication to the health and well-being of every dog.\n\nWe do not set a single flat price for all puppies. The price of each puppy may vary depending on pedigree, individual qualities, parental achievements, the puppy's purpose (companion, show, or breeding), and availability within each litter.\n\n**Prices start from €1,500, depending on breed, pedigree, and the puppy's purpose.**`,
    },
    {
      id: "preturi-cta",
      type: "button",
      bg: "none",
      align: "left",
      label: ro ? "Pui & Prețuri" : "Puppies & Pricing",
      href: "/p/preturi",
      style: "secondary",
    },
    {
      id: "pui",
      type: "litters",
      bg: "paper",
      align: "left",
      eyebrow: ro ? "Cuiburi" : "Litters",
      title: ro ? "Fătări în curs și planificate" : "Current & planned litters",
    },
    {
      id: "haita",
      type: "breeders",
      bg: "none",
      align: "left",
      eyebrow: ro ? "Exemplarele noastre" : "Our dogs",
      title: ro ? "Câinii noștri" : "Meet our dogs",
      buttonLabel: ro ? "Vezi toate rasele" : "Explore all breeds",
      buttonHref: "/rase",
    },
    {
      id: "galerie",
      type: "photos",
      bg: "paper",
      align: "left",
      eyebrow: ro ? "Galerie" : "Gallery",
      title: ro ? "Momente din canisă și expoziții" : "Moments from our kennel & shows",
    },
    {
      id: "recenzii",
      type: "reviews",
      bg: "none",
      align: "left",
      eyebrow: ro ? "Recenzii" : "Reviews",
      title: ro ? "Ce spun familiile" : "What families say",
    },
  ];
}

function aboutPageBlocks(l: "ro" | "en"): PageBlock[] {
  const ro = l === "ro";
  return [
    {
      id: "titlu",
      type: "heading",
      bg: "none",
      align: "center",
      level: "page",
      eyebrow: ro ? "Despre mine" : "About me",
      text: ro ? "Krisztina — fondatoarea Angels in Leash" : "Krisztina — Founder of Angels in Leash",
      subtitle: ro
        ? "Excelența nu este un obiectiv. Este standardul după care aleg să lucrez și să trăiesc, în fiecare zi."
        : "Excellence is not a goal. It is the standard by which I choose to work and live, every day.",
    },
    {
      id: "poveste",
      type: "text",
      bg: "none",
      align: "left",
      body: ro
        ? `Bine ați venit!\n\nSunt **Krisztina**, fondatoarea canisei **Angels in Leash**, iar de peste **15 ani** îmi dedic viața selecției și creșterii unor câini care îmbină frumusețea, sănătatea, echilibrul și noblețea caracterului.\n\nActivitatea mea este construită în jurul a trei rase deosebite — **Golden Retriever**, **Toy Poodle** și **Chinese Crested** — fiecare reprezentând un standard de eleganță, inteligență și devotament. Fiecare reproducție este atent planificată, având la bază criterii riguroase de sănătate, genetică, temperament și conformație.\n\nExperiența acumulată în peste un deceniu și jumătate este completată permanent de pregătirea academică. Sunt **studentă la Medicină Veterinară** și **Masterandă în Etologie și Interacțiune Om–Animal**, convinsă că adevărata excelență se construiește prin îmbinarea experienței practice cu fundamentul științific.\n\nAm onoarea de a fi **Președintele Clubului Retrieverilor și Câinilor de Apă din România** (membră Asociația Chinologică Română și Federația Chinologică Internațională), rol prin care susțin dezvoltarea chinologiei românești de calitate, promovarea standardelor internaționale, creșterea responsabilă și bunăstarea câinilor de rasă.\n\nCred cu tărie că un câine excepțional nu se definește doar prin frumusețea sa, ci prin sănătatea sa, echilibrul emoțional, caracterul său și legătura pe care o dezvoltă cu familia sa. Pentru mine, această activitate nu este o profesie, ci o misiune.`
        : `Welcome!\n\nI’m **Krisztina**, the founder of **Angels in Leash**, and for over **15 years** I’ve dedicated my life to selecting and breeding dogs that combine beauty, health, balance, and a noble character.\n\nMy work centers on three exceptional breeds — **Golden Retrievers**, **Toy Poodles**, and **Chinese Crested Dogs** — each representing a standard of elegance, intelligence, and devotion. Each breeding is carefully planned based on rigorous criteria for health, genetics, temperament, and conformation.\n\nThe experience I’ve gained over more than a decade and a half is continually complemented by my academic training. I am a **veterinary medicine student** and a **master’s candidate in Ethology and Human–Animal Interaction**, convinced that true excellence is built by combining practical experience with a scientific foundation.\n\nI have the honor of serving as **President of the Romanian Retriever and Water Dog Club** (a member of the Romanian Kennel Club and the International Kennel Federation), a role through which I support high-quality Romanian dog breeding, international standards, and the welfare of purebred dogs.\n\nI firmly believe that an exceptional dog is defined not only by its beauty, but by its health, emotional balance, character, and the bond it forms with its family. For me, this work is not a profession, but a mission.`,
    },
    {
      id: "cta",
      type: "button",
      bg: "paper",
      align: "center",
      label: ro ? "Aplică pentru un pui" : "Apply for a puppy",
      href: "/rezervari",
      style: "primary",
    },
  ];
}

function philosophyPageBlocks(l: "ro" | "en"): PageBlock[] {
  const ro = l === "ro";
  return [
    {
      id: "titlu",
      type: "heading",
      bg: "none",
      align: "center",
      level: "page",
      eyebrow: ro ? "Filosofia noastră" : "Our philosophy",
      text: ro ? "Construim o moștenire" : "Building a Legacy",
      subtitle: ro
        ? "Adevărata excelență în creșterea câinilor nu se măsoară prin numărul de pui crescuți, ci prin calitatea generațiilor pe care le construim."
        : "True excellence in dog breeding is not measured by the number of puppies raised, but by the quality of the generations we build.",
    },
    {
      id: "corp",
      type: "text",
      bg: "none",
      align: "left",
      body: ro
        ? `O canisă cu viziune nu creează doar câini frumoși. Ea păstrează o moștenire, protejează identitatea unei rase și contribuie responsabil la viitorul acesteia.\n\n### Sănătatea – fundația fiecărei generații\nLa **Angels in Leash**, sănătatea nu este un criteriu secundar, ci fundamentul pe care construim fiecare generație. Înainte de reproducție, evaluăm exemplarele prin testări specifice rasei, analiza istoricului familial și identificarea riscurilor genetice. Programul nostru urmărește reducerea riscului afecțiunilor ereditare, promovarea longevității și menținerea unei structuri fizice corecte.\n\n### Genetica – arta alegerilor corecte\nNu alegem reproducătorii doar pentru ceea ce sunt, ci și pentru ceea ce pot transmite. Urmărim să păstrăm și să îmbunătățim temperamentul specific rasei, sănătatea genetică, conformația armonioasă, expresia și capacitatea de a crea legături profunde cu omul.\n\n### Temperamentul – esența câinelui\nAspectul poate impresiona, însă temperamentul este ceea ce transformă un câine într-un companion extraordinar. Selectăm exemplare echilibrate, încrezătoare și sociabile.\n\n### Creșterea puilor – începutul unei vieți extraordinare\nCreștem un număr limitat de cuiburi pentru a acorda fiecărui pui atenția, îngrijirea și timpul pe care îl merită. Puii cresc într-un mediu pregătit, cu socializare timpurie și expunere treptată la sunete, oameni și situații diferite. Recomandarea către o familie ține cont de temperamentul fiecărui pui și de stilul de viață al viitorilor proprietari.\n\n### O relație pe viață\nResponsabilitatea noastră nu se încheie când un pui pleacă spre noua familie. Rămânem alături de proprietarii noștri prin recomandări, sfaturi și suport pe termen lung.\n\n*Nu urmărim doar să creștem câini de calitate. Construim o identitate. Construim o reputație. Construim o moștenire. Păstrarea patrimoniului. Crearea viitorului.*`
        : `A kennel with a vision does more than just produce beautiful dogs. It preserves a legacy, safeguards a breed’s identity, and contributes responsibly to its future.\n\n### Health — the Foundation of Every Generation\nAt **Angels in Leash**, health is not a secondary consideration, but the foundation upon which we build every generation. Before breeding, we evaluate our dogs through breed-specific testing, family history analysis, and genetic risk screening to reduce hereditary conditions, promote longevity, and maintain sound structure.\n\n### Genetics — The Art of Making the Right Choices\nWe select breeding dogs not only for what they are, but also for what they can pass on: breed-specific temperament, genetic health, harmonious conformation, expression, and the ability to form deep bonds with humans.\n\n### Temperament — the Essence of a Dog\nAppearance may impress, but temperament is what makes a dog an extraordinary companion. We select well-balanced, confident, and sociable dogs.\n\n### Raising Puppies — The Beginning of an Extraordinary Life\nWe prioritize quality over quantity and raise a limited number of litters so each puppy receives individualized care, early socialization, and controlled exposure to sounds, people, and environments. Each puppy is matched to its family based on temperament and lifestyle.\n\n### A Lifelong Relationship\nOur responsibility doesn’t end when a puppy leaves for its new home. We stand by our owners with recommendations, advice, and long-term support.\n\n*We don’t just aim to breed high-quality dogs. We’re building an identity. We’re building a reputation. We’re building a legacy. Preserving Heritage. Creating the Future.*`,
    },
  ];
}

function pricingPageBlocks(l: "ro" | "en"): PageBlock[] {
  const ro = l === "ro";
  return [
    {
      id: "titlu",
      type: "heading",
      bg: "none",
      align: "center",
      level: "page",
      eyebrow: ro ? "Pui & Investiție" : "Puppies & Investment",
      text: ro ? "Ce înseamnă un pui Angels in Leash" : "What an Angels in Leash Puppy Means",
      subtitle: ro
        ? "Exclusivitatea nu înseamnă un număr limitat de pui. Înseamnă standarde pe care refuzăm să le coborâm."
        : "Exclusivity doesn’t mean a limited number of puppies. It means standards that we refuse to compromise on.",
    },
    {
      id: "detalii",
      type: "text",
      bg: "none",
      align: "left",
      body: ro
        ? `Un pui **Angels in Leash** reprezintă rezultatul a ani de experiență, selecție genetică atentă, planificare responsabilă și dedicare necondiționată pentru sănătatea și bunăstarea fiecărui câine.\n\nNu stabilim un preț unic pentru toți cățelușii. Prețul fiecărui cățeluș poate varia în funcție de pedigree, calitățile individuale, realizările părinților, destinația puiului (companie, expoziții sau reproducție) și disponibilitatea din cadrul fiecărui cuib.\n\n**Prețurile încep de la 1.500 €**, în funcție de rasă, pedigree și destinația puiului.\n\n### Programul de dezvoltare & ce include un pui Angels in Leash\n- Manipularea și socializarea zilnică\n- Stimularea neurologică timpurie (ENS)\n- Inițierea timpurie în mirosuri și desensibilizarea la sunete\n- Prezentarea diferitelor suprafețe, obiecte și medii\n- Învățarea de a purta zgardă și începerea dresajului cu lesa\n- Învățarea unor concepte simple precum „așteaptă”, „înapoi” și „culcat”\n- Familiarizarea cu apa, plimbările cu mașina și întâlnirea cu oameni noi\n- Evaluarea temperamentului și a personalității fiecărui cățeluș\n- **Pedigree emis de Cartea de Origine Română (COR)**\n- Microcip și carnet de sănătate\n- Vaccinări și deparazitări corespunzătoare vârstei\n- Evaluare veterinară înainte de plecare\n- Contract de vânzare și kit de plecare pentru noua familie\n- Consiliere și suport pe toată durata vieții câinelui\n\n*La Angels in Leash, nu vindem doar pui de rasă. Construim relații bazate pe încredere și oferim companioni care vor face parte din viața dumneavoastră pentru mulți ani.*`
        : `An **Angels in Leash** puppy is the result of years of experience, careful genetic selection, responsible planning, and an unconditional dedication to the health and well-being of every dog.\n\nWe do not set a single price for all puppies. The price of each puppy may vary depending on pedigree, individual qualities, the parents’ achievements, the puppy’s intended use (companion, shows, or breeding), and availability within each litter.\n\n**Prices start at €1,500**, depending on the breed and pedigree.\n\n### Development Program & What Is Included\n- Daily handling and socialization\n- Early neurological stimulation (ENS)\n- Early exposure to different smells and desensitization to sounds\n- Exposure to different surfaces, objects, and environments\n- Learning to wear a collar and beginning leash training\n- Learning simple commands such as “wait,” “back,” and “down”\n- Getting accustomed to water, car rides, and meeting new people\n- Assessment of each puppy’s temperament and personality\n- **Pedigree issued by the Romanian Stud Book (COR)**\n- Microchip and health record\n- Age-appropriate vaccinations and deworming\n- Pre-departure veterinary evaluation\n- Sales contract and starter kit for the new family\n- Advice and support throughout the dog’s life\n\n*At Angels in Leash, we don’t just sell purebred puppies. We build relationships based on trust and provide companions who will be part of your life for many years to come.*`,
    },
    {
      id: "pui",
      type: "litters",
      bg: "paper",
      align: "left",
      eyebrow: ro ? "Cuiburi" : "Litters",
      title: ro ? "Fătări în curs și planificate" : "Current & planned litters",
    },
    {
      id: "cta",
      type: "button",
      bg: "paper",
      align: "center",
      label: ro ? "Completează chestionarul pentru un pui" : "Apply for a puppy",
      href: "/rezervari",
      style: "primary",
    },
  ];
}

type DogSeed = {
  key: string;
  name: string;
  callName: string;
  sex: "mascul" | "femela";
  breed: "golden" | "poodle" | "chinese";
  bioRo: string;
  bioEn: string;
};

const DOGS: DogSeed[] = [
  // Golden Retriever (15)
  { key: "golden_camino", name: "Angels in Leash Camino de Santiago", callName: "Camino", sex: "mascul", breed: "golden", bioRo: "Exemplar Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever bred at Angels in Leash." },
  { key: "golden_fifty", name: "Angels in Leash Fifty Shades of Gold", callName: "Fifty Shades", sex: "mascul", breed: "golden", bioRo: "Exemplar Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever bred at Angels in Leash." },
  { key: "golden_last_time", name: "Angels in Leash For The Last Time", callName: "For The Last Time", sex: "mascul", breed: "golden", bioRo: "Exemplar Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever bred at Angels in Leash." },
  { key: "golden_boots", name: "Angels in Leash Girl in Gold Boots", callName: "Girl in Gold Boots", sex: "femela", breed: "golden", bioRo: "Femelă Golden Retriever crescută în canisa Angels in Leash.", bioEn: "Golden Retriever female bred at Angels in Leash." },
  { key: "golden_style", name: "Angels in Leash God Gave Me Style", callName: "Style", sex: "mascul", breed: "golden", bioRo: "Exemplar Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever bred at Angels in Leash." },
  { key: "golden_il_divo", name: "Angels in Leash Il Divo", callName: "Il Divo", sex: "mascul", breed: "golden", bioRo: "Mascul Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever male bred at Angels in Leash." },
  { key: "golden_iluminati", name: "Angels in Leash Iluminati", callName: "Iluminati", sex: "mascul", breed: "golden", bioRo: "Exemplar Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever bred at Angels in Leash." },
  { key: "golden_kiss", name: "Angels in Leash Kiss Kiss Bang Bang", callName: "Kiss", sex: "femela", breed: "golden", bioRo: "Exemplar Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever bred at Angels in Leash." },
  { key: "golden_dynasty", name: "Angels in Leash Legend of a Dynasty", callName: "Legend", sex: "mascul", breed: "golden", bioRo: "Exemplar Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever bred at Angels in Leash." },
  { key: "golden_paris", name: "Angels in Leash Rendezvous in Paris", callName: "Paris", sex: "femela", breed: "golden", bioRo: "Exemplar Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever bred at Angels in Leash." },
  { key: "golden_truly", name: "Angels in Leash Truly Madly Deeply", callName: "Truly", sex: "femela", breed: "golden", bioRo: "Exemplar Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever bred at Angels in Leash." },
  { key: "golden_uplifting", name: "Angels in Leash Uplifting Paw", callName: "Uplifting Paw", sex: "mascul", breed: "golden", bioRo: "Exemplar Golden Retriever crescut în canisa Angels in Leash.", bioEn: "Golden Retriever bred at Angels in Leash." },
  { key: "golden_glitters", name: "Glitters Vainqueur de Goliath", callName: "Goliath", sex: "mascul", breed: "golden", bioRo: "Mascul Golden Retriever din linii internaționale de prestigiu.", bioEn: "Golden Retriever male from prestigious international bloodlines." },
  { key: "golden_vivaldi", name: "Golden Rose Bay's Vivaldi Viola", callName: "Viola", sex: "femela", breed: "golden", bioRo: "Femelă Golden Retriever din linii internaționale de prestigiu.", bioEn: "Golden Retriever female from prestigious international bloodlines." },
  { key: "golden_jasper", name: "Jasper de Ria Vela", callName: "Jasper", sex: "mascul", breed: "golden", bioRo: "Mascul Golden Retriever din linii internaționale de prestigiu.", bioEn: "Golden Retriever male from prestigious international bloodlines." },

  // Toy Poodle (4)
  { key: "poodle_vivien", name: "Amore Veritas Vivien", callName: "Vivien", sex: "femela", breed: "poodle", bioRo: "Femelă Toy Poodle cu expresie rafinată și temperament echilibrat.", bioEn: "Toy Poodle female with refined expression and balanced temperament." },
  { key: "poodle_nabbi", name: "Elite Pom Nabbi", callName: "Nabbi", sex: "femela", breed: "poodle", bioRo: "Toy Poodle din linii selecționate pentru tipicitate și sănătate.", bioEn: "Toy Poodle from bloodlines selected for typicity and health." },
  { key: "poodle_candy", name: "Legends of a Dynasty A'Candy", callName: "Candy", sex: "femela", breed: "poodle", bioRo: "Femelă Toy Poodle, elegantă, inteligentă și afectuoasă.", bioEn: "Toy Poodle female, elegant, intelligent, and affectionate." },
  { key: "poodle_zubi", name: "Legends of a Dynasty A'Zubi", callName: "Zubi", sex: "mascul", breed: "poodle", bioRo: "Toy Poodle din programul de selecție Angels in Leash.", bioEn: "Toy Poodle from the Angels in Leash breeding program." },

  // Chinese Crested (4)
  { key: "chinese_amadeus", name: "Angels in Leash Amadeus", callName: "Amadeus", sex: "mascul", breed: "chinese", bioRo: "Mascul Chinese Crested crescut în canisa Angels in Leash.", bioEn: "Chinese Crested male bred at Angels in Leash." },
  { key: "chinese_emperor", name: "Ciao Bella's Emperor Wu Flies Over The Atlantic", callName: "Emperor Wu", sex: "mascul", breed: "chinese", bioRo: "Mascul Chinese Crested din linii internaționale de expoziție.", bioEn: "Chinese Crested male from international show bloodlines." },
  { key: "chinese_sophie", name: "Coromar Baby Sophie", callName: "Baby Sophie", sex: "femela", breed: "chinese", bioRo: "Femelă Chinese Crested elegantă și devotată.", bioEn: "Elegant and devoted Chinese Crested female." },
  { key: "chinese_marilyn", name: "Valkrest Marilyn Monroe", callName: "Marilyn Monroe", sex: "femela", breed: "chinese", bioRo: "Femelă Chinese Crested cu tipicitate și temperament remarcabil.", bioEn: "Chinese Crested female with remarkable typicity and temperament." },
];

type WaitlistQuestionSeed = {
  labelRo: string;
  labelEn: string;
  kind: "text" | "textarea" | "select" | "yesno";
  optionsRo?: string;
  optionsEn?: string;
  required: boolean;
};

const WAITLIST_QUESTIONS: WaitlistQuestionSeed[] = [
  {
    labelRo: "Sunteți interesați de:",
    labelEn: "You are interested in:",
    kind: "select",
    optionsRo: "Companion de familie\nPotențial pentru expoziții canine\nPotențial pentru reproducție\nActivități sportive / dresaj",
    optionsEn: "Family companion\nPotential for dog shows\nPotential for breeding\nSports / training",
    required: true,
  },
  {
    labelRo: "Ați mai avut câini?",
    labelEn: "Have you owned dogs before?",
    kind: "yesno",
    required: true,
  },
  {
    labelRo: "Ați mai deținut această rasă?",
    labelEn: "Have you owned this breed before?",
    kind: "yesno",
    required: true,
  },
  {
    labelRo: "Povestiți-ne despre experiența dumneavoastră cu câinii.",
    labelEn: "Tell us about your experience with dogs.",
    kind: "textarea",
    required: false,
  },
  {
    labelRo: "Locuiți la:",
    labelEn: "Do you live in:",
    kind: "select",
    optionsRo: "Casă\nApartament",
    optionsEn: "A house\nAn apartment",
    required: true,
  },
  {
    labelRo: "Aveți curte securizată?",
    labelEn: "Do you have a secure yard?",
    kind: "yesno",
    required: false,
  },
  {
    labelRo: "Câte persoane locuiesc în gospodărie și există copii (cu ce vârste)?",
    labelEn: "How many people live in your household and are there children (what ages)?",
    kind: "text",
    required: true,
  },
  {
    labelRo: "Aveți alte animale de companie?",
    labelEn: "Do you have any other pets?",
    kind: "text",
    required: false,
  },
  {
    labelRo: "Câte ore pe zi ar rămâne puiul singur?",
    labelEn: "How many hours a day would the puppy be left alone?",
    kind: "text",
    required: true,
  },
  {
    labelRo: "Cine va fi persoana principală responsabilă de îngrijirea lui?",
    labelEn: "Who will be primarily responsible for caring for the puppy?",
    kind: "text",
    required: true,
  },
  {
    labelRo: "Cum intenționați să asigurați mișcarea și stimularea mentală a câinelui?",
    labelEn: "How do you plan to ensure your dog gets enough exercise and mental stimulation?",
    kind: "textarea",
    required: true,
  },
  {
    labelRo: "Aveți deja un medic veterinar ales?",
    labelEn: "Do you already have a veterinarian in mind?",
    kind: "yesno",
    required: false,
  },
  {
    labelRo: "Sunteți pregătiți pentru responsabilitatea financiară și emoțională pe termen lung a unui câine?",
    labelEn: "Are you prepared for the long-term financial and emotional responsibility of owning a dog?",
    kind: "yesno",
    required: true,
  },
  {
    labelRo: "Cum vă imaginați viața alături de noul dumneavoastră companion?",
    labelEn: "How do you envision life with your new companion?",
    kind: "textarea",
    required: false,
  },
  {
    labelRo: "De ce ați ales această rasă și ce calități apreciați cel mai mult la un câine?",
    labelEn: "Why did you choose this breed and what qualities do you value most in a dog?",
    kind: "textarea",
    required: true,
  },
  {
    labelRo: "De ce considerați că un pui Angels in Leash s-ar potrivi familiei dumneavoastră?",
    labelEn: "Why do you think an Angels in Leash puppy would be a good fit for your family?",
    kind: "textarea",
    required: true,
  },
  {
    labelRo: "Disponibilitate",
    labelEn: "Availability",
    kind: "select",
    optionsRo: "Un pui disponibil în prezent\nUn cuib viitor\nDoriți să fiți contactați pentru planificări viitoare",
    optionsEn: "A puppy currently available\nA future litter\nBeing contacted for future planning",
    required: true,
  },
  {
    labelRo: "Când v-ați dori să primiți puiul în familie?",
    labelEn: "When would you like to welcome the puppy into your family?",
    kind: "text",
    required: false,
  },
];

/**
 * Seeds the Angels in Leash kennel (3 breeds, 23 dogs, bilingual RO/EN pages,
 * and the puppy application questionnaire). Idempotent: no-op if a kennel exists.
 */
export const seedAngelsKennel = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existingKennel = await ctx.db.query("kennel").first();
    if (existingKennel) {
      return { seeded: false, kennelId: existingKennel._id };
    }

    const now = new Date().toISOString();
    const taglineRo = "Unde excelența devine moștenire — Golden Retriever, Toy Poodle & Chinese Crested.";
    const taglineEn = "Where excellence becomes legacy — Golden Retriever, Toy Poodle & Chinese Crested.";
    const aboutRo =
      "Canisă cu peste 15 ani de experiență în selecția și creșterea responsabilă a raselor Golden Retriever, Toy Poodle și Chinese Crested.";
    const aboutEn =
      "Kennel with over 15 years of experience in the responsible selection and breeding of Golden Retrievers, Toy Poodles, and Chinese Crested Dogs.";

    const kennelId = await ctx.db.insert("kennel", {
      name: "Angels in Leash",
      breed: "Golden Retriever, Toy Poodle & Chinese Crested",
      tagline: taglineRo,
      about: aboutRo,
      city: "România",
      email: "contact@angelsinleash.ro",
      emailFrom: "no-reply@angelsinleash.com",
      phone: "+40 700 000 000",
      socials: {
        facebook: "https://www.facebook.com/angelsinleashkennel",
        instagram: "https://www.instagram.com/angelsinleash",
        tiktok: "https://www.tiktok.com/@angelsinleash",
      },
      plan: "pro",
      maxBreeds: 3,
      theme: resolveTheme({ preset: "royal-velvet" }),
    });

    await saveTranslations(
      ctx,
      "kennel",
      String(kennelId),
      [
        ["tagline", { ro: taglineRo, en: taglineEn }],
        ["about", { ro: aboutRo, en: aboutEn }],
      ],
      now,
    );

    const goldenRo = goldenBlocks("ro");
    const goldenEn = goldenBlocks("en");
    const goldenSummaryRo =
      "Eleganță, inteligență și devotament. Linii selecționate pentru sănătate (HD, ED, oftalmologie, cardiologie, ADN) și temperament echilibrat.";
    const goldenSummaryEn =
      "Elegance, intelligence, and devotion. Bloodlines selected for health (HD, ED, ophthalmology, cardiology, DNA) and balanced temperament.";

    const goldenId = await ctx.db.insert("breeds", {
      name: "Golden Retriever",
      shortName: "Golden Retriever",
      slug: "golden-retriever",
      summary: goldenSummaryRo,
      blocks: goldenRo,
      isPublic: true,
      position: 0,
      updatedAt: now,
    });
    await saveTranslations(
      ctx,
      "breeds",
      String(goldenId),
      [
        ["summary", { ro: goldenSummaryRo, en: goldenSummaryEn }],
        ...pairBlocks(goldenRo, goldenEn),
      ],
      now,
    );

    const poodleRo = poodleBlocks("ro");
    const poodleEn = poodleBlocks("en");
    const poodleSummaryRo =
      "Eleganță, inteligență și rafinament într-un format compact. Blană cu năpârlire redusă și evaluări complete de sănătate.";
    const poodleSummaryEn =
      "Elegance, intelligence, and refinement in a compact size. Low-shedding coat and comprehensive health evaluations.";

    const poodleId = await ctx.db.insert("breeds", {
      name: "Toy Poodle",
      shortName: "Toy Poodle",
      slug: "toy-poodle",
      summary: poodleSummaryRo,
      blocks: poodleRo,
      isPublic: true,
      position: 1,
      updatedAt: now,
    });
    await saveTranslations(
      ctx,
      "breeds",
      String(poodleId),
      [
        ["summary", { ro: poodleSummaryRo, en: poodleSummaryEn }],
        ...pairBlocks(poodleRo, poodleEn),
      ],
      now,
    );

    const chineseRo = chineseBlocks("ro");
    const chineseEn = chineseBlocks("en");
    const chineseSummaryRo =
      "O rasă unică și exclusivistă (Hairless & Powder Puff), profund devotată familiei, testată ECVO, ortopedic și ADN.";
    const chineseSummaryEn =
      "A unique and exclusive breed (Hairless & Powder Puff), deeply devoted to family, tested ECVO, orthopedic, and DNA.";

    const chineseId = await ctx.db.insert("breeds", {
      name: "Chinese Crested",
      shortName: "Chinese Crested",
      slug: "chinese-crested",
      summary: chineseSummaryRo,
      blocks: chineseRo,
      isPublic: true,
      position: 2,
      updatedAt: now,
    });
    await saveTranslations(
      ctx,
      "breeds",
      String(chineseId),
      [
        ["summary", { ro: chineseSummaryRo, en: chineseSummaryEn }],
        ...pairBlocks(chineseRo, chineseEn),
      ],
      now,
    );

    const breedByKey: Record<DogSeed["breed"], Id<"breeds">> = {
      golden: goldenId,
      poodle: poodleId,
      chinese: chineseId,
    };

    const dogIds: Record<string, Id<"dogs">> = {};
    for (const d of DOGS) {
      const slug = d.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const dogId = await ctx.db.insert("dogs", {
        name: d.name,
        callName: d.callName,
        sex: d.sex,
        kind: "reproducator",
        status: "activ",
        bio: d.bioRo,
        isPublic: true,
        breedId: breedByKey[d.breed],
        slug,
        legacyId: d.key,
      });
      dogIds[d.key] = dogId;
      await saveTranslations(ctx, "dogs", String(dogId), [["bio", { ro: d.bioRo, en: d.bioEn }]], now);
    }

    // Home page
    const homeRo = homeBlocks("ro");
    const homeEn = homeBlocks("en");
    const homeDescRo =
      "Angels in Leash — canisă dedicată raselor Golden Retriever, Toy Poodle și Chinese Crested. Unde excelența devine moștenire.";
    const homeDescEn =
      "Angels in Leash — kennel dedicated to Golden Retriever, Toy Poodle, and Chinese Crested breeds. Where excellence becomes legacy.";
    const homeId = await ctx.db.insert("pages", {
      slug: "acasa",
      title: "Acasă",
      description: homeDescRo,
      blocks: homeRo,
      status: "publicat",
      showInNav: false,
      publishedAt: now,
      updatedAt: now,
      systemKey: "home",
    });
    await saveTranslations(
      ctx,
      "pages",
      String(homeId),
      [
        ["title", { ro: "Acasă", en: "Home" }],
        ["description", { ro: homeDescRo, en: homeDescEn }],
        ...pairBlocks(homeRo, homeEn),
      ],
      now,
    );

    // Custom pages in navigation
    const aboutPageRo = aboutPageBlocks("ro");
    const aboutPageEn = aboutPageBlocks("en");
    const aboutPageId = await ctx.db.insert("pages", {
      slug: "despre-noi",
      title: "Despre noi",
      description: aboutPageRo[0].type === "heading" ? aboutPageRo[0].subtitle : undefined,
      blocks: aboutPageRo,
      status: "publicat",
      showInNav: true,
      publishedAt: now,
      updatedAt: now,
    });
    await saveTranslations(
      ctx,
      "pages",
      String(aboutPageId),
      [
        ["title", { ro: "Despre noi", en: "About us" }],
        ...pairBlocks(aboutPageRo, aboutPageEn),
      ],
      now,
    );

    const philoRo = philosophyPageBlocks("ro");
    const philoEn = philosophyPageBlocks("en");
    const philoPageId = await ctx.db.insert("pages", {
      slug: "filosofia-noastra",
      title: "Filosofia noastră",
      description: philoRo[0].type === "heading" ? philoRo[0].subtitle : undefined,
      blocks: philoRo,
      status: "publicat",
      showInNav: true,
      publishedAt: now,
      updatedAt: now,
    });
    await saveTranslations(
      ctx,
      "pages",
      String(philoPageId),
      [
        ["title", { ro: "Filosofia noastră", en: "Our philosophy" }],
        ...pairBlocks(philoRo, philoEn),
      ],
      now,
    );

    const priceRo = pricingPageBlocks("ro");
    const priceEn = pricingPageBlocks("en");
    const pricePageId = await ctx.db.insert("pages", {
      slug: "preturi",
      title: "Pui & Prețuri",
      description: priceRo[0].type === "heading" ? priceRo[0].subtitle : undefined,
      blocks: priceRo,
      status: "publicat",
      showInNav: true,
      publishedAt: now,
      updatedAt: now,
    });
    await saveTranslations(
      ctx,
      "pages",
      String(pricePageId),
      [
        ["title", { ro: "Pui & Prețuri", en: "Puppies & Pricing" }],
        ...pairBlocks(priceRo, priceEn),
      ],
      now,
    );

    // Waitlist questionnaire
    for (const [idx, q] of WAITLIST_QUESTIONS.entries()) {
      const qId = await ctx.db.insert("waitlistQuestions", {
        label: q.labelRo,
        kind: q.kind,
        options: q.optionsRo,
        required: q.required,
        active: true,
        position: idx,
      });
      const pairs: Array<[string, TranslationPair]> = [["label", { ro: q.labelRo, en: q.labelEn }]];
      if (q.optionsRo && q.optionsEn) {
        pairs.push(["options", { ro: q.optionsRo, en: q.optionsEn }]);
      }
      await saveTranslations(ctx, "waitlistQuestions", String(qId), pairs, now);
    }

    // Default notification rules & SEO
    for (const d of DEFAULT_RULES) {
      const template = await ctx.db.insert("notificationTemplates", {
        name: d.name,
        subject: d.subject,
        body: d.body,
      });
      await ctx.db.insert("notificationRules", {
        event: d.event,
        daysBefore: d.days,
        recipient: d.recipient,
        template,
        enabled: false,
      });
    }
    await ctx.db.insert("seoSettings", {
      titleTemplate: DEFAULT_TITLE_TEMPLATE,
      defaultDescription: homeDescRo,
      updatedAt: now,
    });

    return {
      seeded: true,
      kennelId,
      breeds: { goldenId, poodleId, chineseId },
      dogIds,
    };
  },
});

export const generateUploadUrl = internalMutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

/** Attaches uploaded _storage images to kennel, breeds, dogs, and gallery. */
export const attachAngelsImages = internalMutation({
  args: {
    logo: v.id("_storage"),
    cover: v.id("_storage"),
    breedCovers: v.object({
      golden: v.id("_storage"),
      poodle: v.id("_storage"),
      chinese: v.id("_storage"),
    }),
    dogPhotos: v.record(v.string(), v.id("_storage")),
    gallery: v.array(v.object({ image: v.id("_storage"), captionRo: v.string(), captionEn: v.string() })),
  },
  handler: async (ctx, args) => {
    const now = new Date().toISOString();
    const kennel = await ctx.db.query("kennel").first();
    if (kennel) {
      await ctx.db.patch("kennel", kennel._id, {
        logo: args.logo,
        cover: args.cover,
      });
    }

    const breeds = await ctx.db.query("breeds").collect();
    for (const b of breeds) {
      if (b.slug === "golden-retriever") {
        await ctx.db.patch("breeds", b._id, { coverImage: args.breedCovers.golden });
      } else if (b.slug === "toy-poodle") {
        await ctx.db.patch("breeds", b._id, { coverImage: args.breedCovers.poodle });
      } else if (b.slug === "chinese-crested") {
        await ctx.db.patch("breeds", b._id, { coverImage: args.breedCovers.chinese });
      }
    }

    const dogs = await ctx.db.query("dogs").collect();
    for (const dog of dogs) {
      if (dog.legacyId && args.dogPhotos[dog.legacyId]) {
        const mainId = args.dogPhotos[dog.legacyId];
        await ctx.db.patch("dogs", dog._id, { photo: mainId, photos: [mainId] });
      }
    }

    for (const [idx, g] of args.gallery.entries()) {
      const photoId = await ctx.db.insert("galleryPhotos", {
        image: g.image,
        category: "canisa",
        caption: g.captionRo,
        addedAt: new Date(Date.now() - idx * 60_000).toISOString(),
      });
      await saveTranslations(
        ctx,
        "galleryPhotos",
        String(photoId),
        [["caption", { ro: g.captionRo, en: g.captionEn }]],
        now,
      );
    }

    return { ok: true };
  },
});

export const setThemePreset = internalMutation({
  args: { preset: themePresetV },
  handler: async (ctx, args) => {
    const kennel = await ctx.db.query("kennel").first();
    if (!kennel) return { updated: false };
    await ctx.db.patch("kennel", kennel._id, {
      theme: resolveTheme({ preset: args.preset }),
    });
    return { updated: true, preset: args.preset };
  },
});

export const refreshHomePage = internalMutation({
  args: {},
  handler: async (ctx) => {
    const home = await ctx.db
      .query("pages")
      .withIndex("by_systemKey", (q) => q.eq("systemKey", "home"))
      .first();
    if (!home) return { updated: false };
    const now = new Date().toISOString();
    const homeRo = homeBlocks("ro");
    const homeEn = homeBlocks("en");
    await ctx.db.patch("pages", home._id, { blocks: homeRo, updatedAt: now });
    const existingTr = await ctx.db
      .query("translations")
      .withIndex("by_table_and_docId", (q) => q.eq("table", "pages").eq("docId", String(home._id)))
      .collect();
    for (const row of existingTr) {
      if (row.field.startsWith("blocks.")) await ctx.db.delete("translations", row._id);
    }
    await saveTranslations(ctx, "pages", String(home._id), pairBlocks(homeRo, homeEn), now);
    // Also update /lista-asteptare -> /rezervari on custom pages
    for (const [slug, roBlocks, enBlocks] of [
      ["despre-noi", aboutPageBlocks("ro"), aboutPageBlocks("en")],
      ["preturi", pricingPageBlocks("ro"), pricingPageBlocks("en")],
    ] as const) {
      const page = await ctx.db
        .query("pages")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .first();
      if (page) {
        await ctx.db.patch("pages", page._id, { blocks: roBlocks, updatedAt: now });
        const trs = await ctx.db
          .query("translations")
          .withIndex("by_table_and_docId", (q) => q.eq("table", "pages").eq("docId", String(page._id)))
          .collect();
        for (const row of trs) {
          if (row.field.startsWith("blocks.")) await ctx.db.delete("translations", row._id);
        }
        await saveTranslations(ctx, "pages", String(page._id), pairBlocks(roBlocks, enBlocks), now);
      }
    }
    return { updated: true };
  },
});

/** Inserts 3 placeholder litters (one per breed) with sample puppies and EN translations. */
export const seedPlaceholderLitters = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("litters").first();
    if (existing) {
      return { seeded: false, message: "Litters already exist." };
    }
    const now = new Date().toISOString();
    const breeds = await ctx.db.query("breeds").collect();
    const dogs = await ctx.db.query("dogs").collect();

    const breedBySlug = new Map(breeds.map((b) => [b.slug, b]));
    const dogByKey = new Map(dogs.filter((d) => d.legacyId).map((d) => [d.legacyId!, d]));

    const golden = breedBySlug.get("golden-retriever");
    const poodle = breedBySlug.get("toy-poodle");
    const chinese = breedBySlug.get("chinese-crested");

    const goldenSire = dogByKey.get("golden_il_divo");
    const goldenDam = dogByKey.get("golden_vivaldi");
    const poodleSire = dogByKey.get("poodle_zubi");
    const poodleDam = dogByKey.get("poodle_vivien");
    const chineseSire = dogByKey.get("chinese_amadeus");
    const chineseDam = dogByKey.get("chinese_sophie");

    const created: Array<Id<"litters">> = [];

    if (golden) {
      const nameRo = "Cuibul A — Golden Retriever";
      const nameEn = "Litter A — Golden Retriever";
      const descRo =
        "Cuib de Golden Retriever din părinți testați oficial (HD-A, ED-0, oftalmologie, cardiologie și panel genetic ADN). Socializare timpurie și stimulare neurologică încă din primele zile.";
      const descEn =
        "Golden Retriever litter from officially tested parents (HD-A, ED-0, ophthalmology, cardiology, and DNA genetic panel). Early socialization and neurological stimulation from day one.";
      const l1 = await ctx.db.insert("litters", {
        name: nameRo,
        slug: "cuibul-a-golden-retriever",
        sire: goldenSire?._id,
        dam: goldenDam?._id,
        status: "nascuta",
        birthDate: "2026-11-18",
        males: 3,
        females: 2,
        price: 750000,
        description: descRo,
        isPublic: true,
        acceptingReservations: true,
        photos: goldenDam?.photo ? [goldenDam.photo] : [],
        breedId: golden._id,
      });
      created.push(l1);
      await saveTranslations(
        ctx,
        "litters",
        String(l1),
        [
          ["name", { ro: nameRo, en: nameEn }],
          ["description", { ro: descRo, en: descEn }],
        ],
        now,
      );

      const collarGold = await ctx.db.insert("collarColors", {
        litter: l1,
        label: "Auriu",
        hex: "#D4AF67",
      });
      const collarPlum = await ctx.db.insert("collarColors", {
        litter: l1,
        label: "Prună",
        hex: "#4D0A2E",
      });

      const pup1 = await ctx.db.insert("dogs", {
        name: "Angels in Leash Aurelius",
        callName: "Aurelius",
        sex: "mascul",
        kind: "pui",
        status: "disponibil",
        birthDate: "2026-11-18",
        color: "Auriu crem",
        isPublic: false,
        litter: l1,
        sire: goldenSire?._id,
        dam: goldenDam?._id,
        collar: collarGold,
        price: 750000,
        breedId: golden._id,
      });
      await ctx.db.insert("dogs", {
        name: "Angels in Leash Aria",
        callName: "Aria",
        sex: "femela",
        kind: "pui",
        status: "disponibil",
        birthDate: "2026-11-18",
        color: "Auriu deschis",
        isPublic: false,
        litter: l1,
        sire: goldenSire?._id,
        dam: goldenDam?._id,
        collar: collarPlum,
        price: 750000,
        breedId: golden._id,
      });
      await ctx.db.insert("weightLogs", { dog: pup1, date: "2026-11-18", weightG: 430 });
      await ctx.db.insert("weightLogs", { dog: pup1, date: "2026-12-02", weightG: 1320 });
      await ctx.db.insert("weightLogs", { dog: pup1, date: "2026-12-16", weightG: 2650 });
    }

    if (poodle) {
      const nameRo = "Cuibul B — Toy Poodle";
      const nameEn = "Litter B — Toy Poodle";
      const descRo =
        "Cuib confirmat de Toy Poodle din linii selecționate pentru tipicitate, blană bogată și temperament echilibrat. Părinți testați oftalmologic, ortopedic și ADN.";
      const descEn =
        "Confirmed Toy Poodle litter from bloodlines selected for typicity, rich coat, and balanced temperament. Parents tested for eyes, patella, and DNA.";
      const l2 = await ctx.db.insert("litters", {
        name: nameRo,
        slug: "cuibul-b-toy-poodle",
        sire: poodleSire?._id,
        dam: poodleDam?._id,
        status: "confirmata",
        matingDate: "2026-11-05",
        expectedDate: "2027-01-08",
        price: 900000,
        description: descRo,
        isPublic: true,
        acceptingReservations: true,
        photos: poodleDam?.photo ? [poodleDam.photo] : [],
        breedId: poodle._id,
      });
      created.push(l2);
      await saveTranslations(
        ctx,
        "litters",
        String(l2),
        [
          ["name", { ro: nameRo, en: nameEn }],
          ["description", { ro: descRo, en: descEn }],
        ],
        now,
      );
    }

    if (chinese) {
      const nameRo = "Cuibul C — Chinese Crested";
      const nameEn = "Litter C — Chinese Crested";
      const descRo =
        "Cuib planificat de Chinese Crested (varietăți Hairless și Powder Puff) din exemplare cu drept de reproducție FCI și testare completă ECVO, ortopedică și ADN.";
      const descEn =
        "Planned Chinese Crested litter (Hairless & Powder Puff varieties) from FCI-approved breeding dogs with full ECVO, orthopedic, and DNA testing.";
      const l3 = await ctx.db.insert("litters", {
        name: nameRo,
        slug: "cuibul-c-chinese-crested",
        sire: chineseSire?._id,
        dam: chineseDam?._id,
        status: "planificata",
        expectedDate: "2027-03-15",
        price: 800000,
        description: descRo,
        isPublic: true,
        acceptingReservations: true,
        photos: chineseDam?.photo ? [chineseDam.photo] : [],
        breedId: chinese._id,
      });
      created.push(l3);
      await saveTranslations(
        ctx,
        "litters",
        String(l3),
        [
          ["name", { ro: nameRo, en: nameEn }],
          ["description", { ro: descRo, en: descEn }],
        ],
        now,
      );
    }

    return { seeded: true, count: created.length };
  },
});

export const attachDogGalleries = internalMutation({
  args: {
    galleries: v.record(v.string(), v.array(v.id("_storage"))),
  },
  handler: async (ctx, args) => {
    const dogs = await ctx.db.query("dogs").collect();
    let updated = 0;
    for (const dog of dogs) {
      if (!dog.legacyId || !args.galleries[dog.legacyId]) continue;
      const existing = dog.photos ?? (dog.photo ? [dog.photo] : []);
      const merged = Array.from(new Set([...existing, ...args.galleries[dog.legacyId]])).slice(0, 24);
      await ctx.db.patch("dogs", dog._id, {
        photo: dog.photo ?? merged[0],
        photos: merged,
      });
      updated += 1;
    }
    return { updated };
  },
});

export const seedPlaceholderDogDetails = internalMutation({
  args: {},
  handler: async (ctx) => {
    const [dogs, breeds] = await Promise.all([
      ctx.db.query("dogs").collect(),
      ctx.db.query("breeds").collect(),
    ]);
    const breedSlugById = new Map(breeds.map((b) => [b._id, b.slug]));
    const SAMPLE_TITLES = [
      "RO Ch, RO JCh, CACIB",
      "RO JCh, Club Junior Winner",
      "RO Ch, Best of Breed",
      "RO JCh, 2× CAC, 1× rCACIB",
    ];
    let updated = 0;
    for (const [idx, dog] of dogs.entries()) {
      if (dog.kind !== "reproducator") continue;
      const slug = dog.breedId ? breedSlugById.get(dog.breedId) : undefined;
      const defaultHealth =
        slug === "toy-poodle"
          ? "Patella 0/0 · ECVO Clear · PRA-prcd, vWD1, NEWS, DM Clear"
          : slug === "chinese-crested"
            ? "Patella 0/0 · ECVO Clear · PRA-prcd, PLL, vWD Clear"
            : "HD-A, ED-0 · ECVO Clear · Cardio Clear · PRA1/2, GR-PRA, ICT-A, NCL, MD, DM Clear";
      const patch: { titles?: string; healthTests?: string } = {};
      if (!dog.titles) patch.titles = SAMPLE_TITLES[idx % SAMPLE_TITLES.length];
      if (!dog.healthTests) patch.healthTests = defaultHealth;
      if (Object.keys(patch).length > 0) {
        await ctx.db.patch("dogs", dog._id, patch);
        updated += 1;
      }
      const existingPed = await ctx.db
        .query("pedigreeEntries")
        .withIndex("by_dog", (q) => q.eq("dog", dog._id))
        .first();
      if (!existingPed) {
        const prefix =
          slug === "toy-poodle"
            ? "Amore Veritas"
            : slug === "chinese-crested"
              ? "Ciao Bella's"
              : "Angels in Leash";
        const entries: Array<[string, string]> = [
          ["S", `${prefix} Royal Sire`],
          ["D", `${prefix} Noble Lady`],
          ["SS", `${prefix} Grand Duke`],
          ["SD", `${prefix} Velvet Queen`],
          ["DS", `${prefix} Golden Sovereign`],
          ["DD", `${prefix} Starlight`],
        ];
        for (const [pos, name] of entries) {
          await ctx.db.insert("pedigreeEntries", { dog: dog._id, pos, name });
        }
      }
    }
    return { updated };
  },
});

export const updateSocials = internalMutation({
  args: {},
  handler: async (ctx) => {
    const kennel = await ctx.db.query("kennel").first();
    if (!kennel) return { updated: false };
    await ctx.db.patch("kennel", kennel._id, {
      socials: {
        facebook: "https://www.facebook.com/angelsinleashkennel",
        instagram: "https://www.instagram.com/angelsinleash",
        tiktok: "https://www.tiktok.com/@angelsinleash",
      },
    });
    return { updated: true };
  },
});

export const updateEmailFrom = internalMutation({
  args: {},
  handler: async (ctx) => {
    const kennel = await ctx.db.query("kennel").first();
    if (!kennel) return { updated: false };
    await ctx.db.patch("kennel", kennel._id, {
      emailFrom: "no-reply@angelsinleash.com",
    });
    return { updated: true };
  },
});
