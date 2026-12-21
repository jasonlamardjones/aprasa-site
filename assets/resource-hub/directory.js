
const paths=[
'M4 4h16v16H4z M4 12h16 M12 4v16',
'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
'M2 8l10-5 10 5-10 5z M6 11v6q6 4 12 0v-6 M22 8v8',
'M3 7h18v13H3z M9 7V4h6v3 M3 12q9 4 18 0 M12 13v3',
'M6 3h12q2 0 2 2v17l-8-5-8 5V5q0-2 2-2z',
'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
'M3 12h18m-7-7 7 7-7 7','M21 12H3m7-7-7 7 7 7',
'M5 2h14v20H5zM8 6h8M9 11h.1M15 11h.1M9 15h.1M15 15v3M9 18h.1',
'M2 4h20v13H9l-5 4v-4H2zM7 9h10M7 12h6',
'M3 6h18v15H3zM7 3v6M17 3v6M3 11h18M7 15h3M14 15h3',
'M4 22V3h11l5 5v14zM14 3v6h6M8 13h8M8 17h6',
'M2 9l3-6h14l3 6q-2 5-5 1-3 4-5 0-2 4-5 0-3 4-5-1M4 12v9h16v-9M9 21v-6h6v6',
'M3 5h18v14H3zM3 15l6-6 10 10M16 8h.1',
'M4 20V9m8 11V4m8 16v-7M2 20h20',
'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0']
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>'
const items=[
  {
    "id": "UNI-001",
    "c": 1,
    "i": 1,
    "url": "https://www.life-global.org/",
    "values": {
      "title": [
        "HP LIFE — Free Business & Digital Skills",
        "HP LIFE — Formação gratuita em negócios e competências digitais"
      ],
      "card_summary": [
        "Free online business and digital-skills courses from HP LIFE for learners worldwide, with Certificates of Completion available for completed courses.",
        "Cursos online gratuitos da HP LIFE sobre negócios e competências digitais, para pessoas de todo o mundo, com certificados de conclusão disponíveis para quem concluir um curso."
      ],
      "visible_caveat": [
        "Course and language counts may change.",
        "O número de cursos e de idiomas disponíveis pode variar."
      ]
    },
    "brand": "HP Foundation / HP LIFE",
    "price": "free",
    "meta": [
      [
        "Free courses",
        "Cursos gratuitos"
      ],
      [
        "Self-paced online",
        "Online, ao seu ritmo"
      ]
    ]
  },
  {
    "id": "UNI-030",
    "c": 1,
    "i": 2,
    "url": "https://www.open.edu/openlearn/free-courses",
    "values": {
      "title": [
        "OpenLearn — Free Courses from The Open University",
        "OpenLearn — Cursos gratuitos da universidade The Open University"
      ],
      "card_summary": [
        "Free courses from The Open University's OpenLearn platform, with Statements of Participation available for qualifying course completion and free digital badges available on some courses.",
        "Cursos gratuitos da plataforma OpenLearn, da universidade The Open University, com declarações de participação disponíveis para quem cumpra os requisitos de conclusão do curso e distintivos digitais gratuitos disponíveis em alguns cursos."
      ],
      "visible_caveat": [
        "Digital badges are available only on some courses. Statements of Participation and OpenLearn digital badges do not carry formal academic credit.",
        "Os distintivos digitais estão disponíveis apenas em alguns cursos. As declarações de participação e os distintivos digitais da OpenLearn não conferem créditos académicos formais."
      ]
    },
    "brand": "The Open University / OpenLearn",
    "price": "free",
    "meta": [
      [
        "Free courses",
        "Cursos gratuitos"
      ],
      [
        "Self-paced online",
        "Online, ao seu ritmo"
      ]
    ]
  },
  {
    "id": "UNI-003",
    "c": 1,
    "i": 11,
    "url": "https://skillsbuild.org/adult-learners",
    "values": {
      "title": [
        "IBM SkillsBuild for Adults",
        "IBM SkillsBuild para adultos"
      ],
      "card_summary": [
        "Build technology and career skills with free online training.",
        "Desenvolva competências tecnológicas e profissionais com formação online gratuita."
      ],
      "detail_description": [
        "IBM SkillsBuild offers free courses for adult learners in technology and career skills. Selected pathways offer digital credentials when you meet their requirements.",
        "A IBM SkillsBuild oferece cursos gratuitos a adultos nas áreas da tecnologia e das competências profissionais. Alguns percursos formativos disponibilizam credenciais digitais a quem cumpra os respetivos requisitos."
      ],
      "cost": [
        "Free online training.",
        "Formação online gratuita."
      ],
      "language_availability": [
        "English and selected courses in Brazilian Portuguese.",
        "Inglês e alguns cursos em português do Brasil."
      ],
      "geographic_availability": [
        "Online. IBM describes the adult learning offer as accessible from anywhere.",
        "Online. A IBM indica que a oferta de formação para adultos é acessível a partir de qualquer lugar."
      ],
      "eligibility": [
        "Adult learners. Individual pathway requirements vary.",
        "Adultos. Os requisitos variam consoante o percurso formativo."
      ],
      "delivery_format": [
        "Online training.",
        "Formação online."
      ],
      "registration": [
        "An account is needed for the full catalog, progress tracking and digital credentials. Some samples can be viewed before registering.",
        "É necessário criar uma conta para aceder ao catálogo completo, acompanhar o progresso e obter credenciais digitais. Alguns exemplos de conteúdos podem ser consultados antes do registo."
      ],
      "recognition": [
        "Digital credentials are available on qualifying pathways.",
        "Estão disponíveis credenciais digitais em percursos formativos que reúnam as condições aplicáveis."
      ],
      "visible_caveat": [
        "Language and credential requirements vary by course or pathway.",
        "O idioma e os requisitos para obter credenciais variam consoante o curso ou percurso formativo."
      ]
    },
    "brand": "IBM SkillsBuild",
    "price": "free",
    "meta": [
      [
        "Free adult training",
        "Formação gratuita para adultos"
      ],
      [
        "Online",
        "Online"
      ]
    ]
  },
  {
    "id": "UNI-032",
    "c": 1,
    "i": 13,
    "url": "https://www.freecodecamp.org/learn",
    "values": {
      "title": [
        "freeCodeCamp",
        "freeCodeCamp"
      ],
      "card_summary": [
        "Learn to code with free lessons and hands-on projects.",
        "Aprenda a programar com aulas gratuitas e projetos práticos."
      ],
      "detail_description": [
        "Work through coding lessons and build projects in the freeCodeCamp curriculum. You can earn a verified freeCodeCamp certification on qualifying pathways.",
        "Siga as aulas de programação e desenvolva projetos do programa formativo da freeCodeCamp. Pode obter uma certificação verificada da freeCodeCamp nos percursos em que cumpra os requisitos aplicáveis."
      ],
      "cost": [
        "Free learning and certifications.",
        "Formação e certificações gratuitas."
      ],
      "language_availability": [
        "English curriculum verified. Some resources are available in Portuguese.",
        "Programa formativo em inglês verificado. Alguns recursos estão disponíveis em português."
      ],
      "geographic_availability": [
        "Online. Cabo Verde account registration was not tested.",
        "Online. A criação de conta a partir de Cabo Verde não foi testada."
      ],
      "eligibility": [
        "Open learning materials. Certification requirements depend on the pathway.",
        "Materiais de aprendizagem de acesso livre. Os requisitos de certificação dependem do percurso formativo."
      ],
      "delivery_format": [
        "Online, project-based learning.",
        "Aprendizagem online baseada em projetos."
      ],
      "registration": [
        "The curriculum can be browsed without signing in. Check account requirements for tracked progress and certification.",
        "Pode consultar o programa formativo sem iniciar sessão. Confirme os requisitos de conta para acompanhar o progresso e obter certificação."
      ],
      "recognition": [
        "Verified freeCodeCamp certifications are available on qualifying pathways.",
        "Estão disponíveis certificações verificadas da freeCodeCamp nos percursos em que se cumpram os requisitos aplicáveis."
      ],
      "visible_caveat": [
        "Check the current pathway for its requirements and language. Portuguese coverage varies.",
        "Consulte o percurso formativo atual para confirmar os requisitos e o idioma. A disponibilidade de conteúdos em português varia."
      ]
    },
    "brand": "freeCodeCamp",
    "price": "free",
    "meta": [
      [
        "Free learning",
        "Aprendizagem gratuita"
      ],
      [
        "Online",
        "Online"
      ],
      [
        "Self-paced curriculum",
        "Programa formativo ao seu ritmo"
      ]
    ]
  },
  {
    "id": "UNI-002",
    "c": 1,
    "i": 1,
    "url": "https://learn.microsoft.com/pt-br/training/",
    "values": {
      "title": [
        "Microsoft Learn",
        "Microsoft Learn"
      ],
      "card_summary": [
        "Explore free self-paced training for Microsoft technologies.",
        "Explore formação gratuita ao seu ritmo sobre tecnologias da Microsoft."
      ],
      "detail_description": [
        "Microsoft Learn offers free modules and learning paths. Browse the training without a profile, or sign in to track progress and use account features.",
        "A Microsoft Learn oferece módulos e percursos de aprendizagem gratuitos. Consulte a formação sem criar um perfil ou inicie sessão para acompanhar o progresso e utilizar as funcionalidades da conta."
      ],
      "cost": [
        "Training is free. Certification exams typically have a separate fee.",
        "A formação é gratuita. Os exames de certificação têm geralmente um custo à parte."
      ],
      "language_availability": [
        "English and Brazilian Portuguese training pages. Language varies by learning path.",
        "Páginas de formação em inglês e português do Brasil. O idioma varia consoante o percurso de aprendizagem."
      ],
      "geographic_availability": [
        "Online training available to anyone interested in Microsoft products. Exam availability varies.",
        "Formação online disponível para qualquer pessoa interessada nos produtos da Microsoft. A disponibilidade dos exames varia."
      ],
      "eligibility": [
        "Training is open to interested learners. Exam requirements are separate.",
        "A formação está aberta a quem tenha interesse em aprender. Os exames têm requisitos próprios."
      ],
      "delivery_format": [
        "Online modules and self-paced learning paths.",
        "Módulos online e percursos de aprendizagem ao seu ritmo."
      ],
      "registration": [
        "A profile is optional for browsing and required for features such as progress tracking and exam registration.",
        "O perfil é facultativo para consultar a formação e obrigatório para funcionalidades como o acompanhamento do progresso e a inscrição em exames."
      ],
      "recognition": [
        "Professional certifications follow separate exam and credential requirements.",
        "As certificações profissionais estão sujeitas a requisitos próprios de exame e de obtenção de credenciais."
      ],
      "visible_caveat": [
        "Training is free. Certification exams are separate and typically paid.",
        "A formação é gratuita. Os exames de certificação são distintos da formação e geralmente pagos."
      ]
    },
    "brand": "Microsoft Learn",
    "price": "free",
    "meta": [
      [
        "Free training; certification exams generally paid",
        "Formação gratuita; exames de certificação geralmente pagos"
      ],
      [
        "Online · Self-paced",
        "Online · Ao seu ritmo"
      ]
    ]
  },
  {
    "id": "CV-013",
    "c": 2,
    "i": 3,
    "url": "https://iefp.gov.cv/",
    "values": {
      "title": [
        "IEFP Employment and Training Portal",
        "Portal de emprego e formação do IEFP"
      ],
      "card_summary": [
        "Find jobseeker registration and vocational training options in Cabo Verde.",
        "Conheça as opções de inscrição como candidato a emprego e de formação profissional em Cabo Verde."
      ],
      "detail_description": [
        "IEFP’s national portal brings together employment services, jobseeker registration, and vocational training listings. IEFP also lists a centre in São Vicente.",
        "O portal nacional do IEFP reúne serviços de emprego, inscrição de candidatos a emprego e ofertas de formação profissional. O IEFP indica também um centro em São Vicente."
      ],
      "cost": [
        "Fees vary by offer. No overall price verified.",
        "Os custos variam consoante a oferta. Não foi verificado um preço geral."
      ],
      "language_availability": [
        "Portuguese portal. Check the language of each training offer.",
        "Portal em português. Confirme o idioma de cada oferta de formação."
      ],
      "geographic_availability": [
        "Cabo Verde. A service centre is listed for São Vicente.",
        "Cabo Verde. Está indicado um centro de atendimento em São Vicente."
      ],
      "eligibility": [
        "Training entry requirements vary by offer.",
        "Os requisitos de acesso à formação variam consoante a oferta."
      ],
      "delivery_format": [
        "Online gateway to employment and training services. In-person jobseeker registration is also listed.",
        "Portal de acesso a serviços de emprego e formação. Está também indicada a possibilidade de inscrição presencial como candidato a emprego."
      ],
      "registration": [
        "Use the PEPE platform or an IEFP centre for jobseeker registration. Training uses the route listed for each offer.",
        "Utilize a plataforma PEPE ou dirija-se a um centro do IEFP para se inscrever como candidato a emprego. Para a formação, siga a via de inscrição indicada em cada oferta."
      ],
      "recognition": [
        "Check each training offer for any qualification or certificate.",
        "Consulte cada oferta de formação para saber se confere alguma qualificação ou certificado."
      ],
      "visible_caveat": [
        "Check each offer for dates, fees, and entry requirements.",
        "Consulte cada oferta para confirmar as datas, os custos e os requisitos de acesso."
      ]
    },
    "brand": "IEFP Cabo Verde",
    "price": "",
    "meta": [
      [
        "Cabo Verde gateway",
        "Portal de acesso em Cabo Verde"
      ],
      [
        "Online information · Local centres",
        "Informação online · Centros locais"
      ]
    ]
  },
  {
    "id": "CV-003",
    "c": 2,
    "i": 10,
    "url": "https://www.digital.cv/kodeverde",
    "values": {
      "title": [
        "Kodê Verde Digital Training",
        "Kodê Verde — Formação digital"
      ],
      "card_summary": [
        "Explore free digital-skills training listed by Cabo Verde Digital.",
        "Explore a formação gratuita em competências digitais divulgada pela Cabo Verde Digital."
      ],
      "detail_description": [
        "Kodê Verde gathers digital-skills opportunities for people interested in learning and working in technology. The catalog points to free online learning and selected training programmes.",
        "O Kodê Verde reúne oportunidades na área das competências digitais para quem tem interesse em aprender e trabalhar em tecnologia. O catálogo encaminha para opções gratuitas de aprendizagem online e para programas de formação selecionados."
      ],
      "cost": [
        "The catalog identifies free digital training. Check terms for each linked offer.",
        "O catálogo identifica formação digital gratuita. Confirme as condições de cada oferta através da respetiva ligação."
      ],
      "language_availability": [
        "Selected Portuguese and English resources.",
        "Alguns recursos em português e inglês."
      ],
      "geographic_availability": [
        "Cabo Verde-focused portal. Online destinations have their own access terms.",
        "Portal orientado para Cabo Verde. Os recursos online a que encaminha têm condições de acesso próprias."
      ],
      "eligibility": [
        "Eligibility and any prerequisites vary by course or programme.",
        "As condições de elegibilidade e eventuais pré-requisitos variam consoante o curso ou programa."
      ],
      "delivery_format": [
        "Online catalog with links to courses and programmes.",
        "Catálogo online com ligações para cursos e programas."
      ],
      "registration": [
        "Follow the specific provider’s instructions for enrollment. A catalog sign-up does not enroll you in a cohort.",
        "Siga as instruções de inscrição da entidade responsável por cada oferta. O registo no catálogo não equivale à inscrição numa turma."
      ],
      "recognition": [
        "Recognition varies by course. No catalog-wide credential verified.",
        "O reconhecimento varia consoante o curso. Não foi verificada nenhuma credencial comum a todo o catálogo."
      ],
      "visible_caveat": [
        "Check the provider’s course page for current enrollment, eligibility and any certificate.",
        "Consulte a página do curso da entidade responsável para confirmar as condições atuais de inscrição, a elegibilidade e a eventual atribuição de um certificado."
      ]
    },
    "brand": "Cabo Verde Digital",
    "price": "variable",
    "meta": [
      [
        "Catalog includes free courses; check each provider",
        "Catálogo com cursos gratuitos; confirme junto de cada entidade responsável"
      ],
      [
        "Online catalog",
        "Catálogo online"
      ]
    ]
  },
  {
    "id": "UNI-022",
    "c": 2,
    "i": 2,
    "url": "https://openenglishcommunity.org/page/massive-open-online-courses-moocs",
    "values": {
      "title": [
        "OPEN MOOCs",
        "OPEN MOOCs"
      ],
      "card_summary": [
        "Browse free online courses for English learners, professionals and teachers.",
        "Explore cursos online gratuitos para quem aprende inglês, profissionais e professores."
      ],
      "detail_description": [
        "The Online Professional English Network offers free online courses for English learners, professionals and teachers. Follow the enrollment instructions on the individual course page.",
        "A Online Professional English Network oferece cursos online gratuitos para quem aprende inglês, profissionais e professores. Siga as instruções de inscrição na página de cada curso."
      ],
      "cost": [
        "Free MOOCs.",
        "MOOCs gratuitos."
      ],
      "language_availability": [
        "English-language offer. Portuguese delivery was not verified.",
        "Oferta em inglês. Não foi confirmada a disponibilização de formação em português."
      ],
      "geographic_availability": [
        "The operator describes MOOCs as open to anyone. Courses are online.",
        "A entidade responsável descreve os MOOCs como abertos a qualquer pessoa. Os cursos decorrem online."
      ],
      "eligibility": [
        "The MOOC catalog permits open enrollment, with course-specific audience guidance and dates.",
        "O catálogo de MOOCs permite a inscrição aberta, com indicações sobre o público-alvo e datas específicas de cada curso."
      ],
      "delivery_format": [
        "Self-paced and facilitated online courses.",
        "Cursos online ao seu ritmo e cursos online com apoio de facilitadores."
      ],
      "registration": [
        "Use the link for the individual course. The MOOC catalog says a separate application is not required.",
        "Utilize a ligação do curso em questão. O catálogo de MOOCs indica que não é necessário apresentar uma candidatura separada."
      ],
      "recognition": [
        "Certificates are available for qualifying course completion. Confirm any score or badge terms on the course page.",
        "Estão disponíveis certificados para quem cumpra os requisitos de conclusão do curso. Confirme na página do curso eventuais condições relativas à classificação ou aos distintivos."
      ],
      "visible_caveat": [
        "Enrollment dates and completion requirements vary by course.",
        "As datas de inscrição e os requisitos de conclusão variam consoante o curso."
      ]
    },
    "brand": "Online Professional English Network (OPEN)",
    "price": "free",
    "meta": [
      [
        "Free MOOCs",
        "MOOCs gratuitos"
      ],
      [
        "Online",
        "Online"
      ],
      [
        "Self-paced and facilitated options",
        "Ao seu ritmo ou com apoio de facilitadores"
      ]
    ]
  },
  {
    "id": "CV-016",
    "c": 3,
    "i": 12,
    "url": "https://www.camara.cv/",
    "values": {
      "title": [
        "Câmara de Comércio de Barlavento",
        "Câmara de Comércio de Barlavento"
      ],
      "card_summary": [
        "Explore the Mindelo chamber’s business services and professional training.",
        "Conheça os serviços de apoio aos negócios e a formação profissional da Câmara de Comércio sediada em Mindelo."
      ],
      "detail_description": [
        "The Câmara de Comércio de Barlavento provides business services and training in the Barlavento region. Its site lists in-person services and links to online training for businesses and professionals.",
        "A Câmara de Comércio de Barlavento presta serviços às empresas e oferece formação na região do Barlavento. O seu site apresenta serviços presenciais e ligações para formação online destinada a empresas e profissionais."
      ],
      "cost": [
        "CCB lists eCamara online courses as free for members. Non-member fees vary or are unverified.",
        "A CCB indica que os cursos online da eCamara são gratuitos para os associados. Os custos para não associados variam ou não foram verificados."
      ],
      "language_availability": [
        "Portuguese information pages. Course language varies or is unverified.",
        "Páginas informativas em português. O idioma dos cursos varia ou não foi verificado."
      ],
      "geographic_availability": [
        "Based in Mindelo, São Vicente. Serves the Barlavento region.",
        "Com sede em Mindelo, São Vicente. Abrange a região do Barlavento."
      ],
      "eligibility": [
        "Businesses and professionals. Member benefits and training requirements vary.",
        "Empresas e profissionais. Os benefícios dos associados e os requisitos de formação variam."
      ],
      "delivery_format": [
        "Business-service website, in-person services and an online training offer.",
        "Site de serviços às empresas, serviços presenciais e oferta de formação online."
      ],
      "registration": [
        "Contact CCB or follow the notice for the course or service. Account terms on the separate e-learning site were not confirmed.",
        "Contacte a CCB ou siga as indicações do anúncio do curso ou serviço. As condições da conta no site de formação online separado não foram confirmadas."
      ],
      "recognition": [
        "Check the individual course. No learner credential is stated for the gateway.",
        "Consulte as condições de cada curso. Não é indicada nenhuma credencial de aprendizagem para este portal."
      ],
      "visible_caveat": [
        "CCB lists eCamara courses as free for members. Check fees and entry conditions with the chamber.",
        "A CCB indica que os cursos da eCamara são gratuitos para os associados. Confirme os custos e as condições de acesso junto da Câmara."
      ]
    },
    "brand": "Câmara de Comércio de Barlavento (CCB)",
    "price": "variable",
    "meta": [
      [
        "Mindelo business support",
        "Apoio aos negócios no Mindelo"
      ],
      [
        "Online and in-person services",
        "Serviços online e presenciais"
      ],
      [
        "eCamara learning free for members; other fees vary or are unverified",
        "Formação eCamara gratuita para associados; outros custos variam ou não foram verificados"
      ]
    ]
  },
  {
    "id": "CV-027",
    "c": 3,
    "i": 15,
    "url": "https://progarante.cv/casa-do-empreendedor/",
    "values": {
      "title": [
        "Casa do Empreendedor",
        "Casa do Empreendedor"
      ],
      "card_summary": [
        "Find out where to seek technical and financial support for a Cabo Verde business.",
        "Saiba onde procurar apoio técnico e financeiro para uma empresa em Cabo Verde."
      ],
      "detail_description": [
        "Casa do Empreendedor brings together information and routes to business support through Pró-Garante, Pró Empresa and Pró-Capital. Use it to find the right institution for your next step.",
        "A Casa do Empreendedor reúne informação e indica formas de aceder ao apoio aos negócios através da Pró-Garante, da Pró Empresa e da Pró-Capital. Utilize este recurso para identificar a instituição adequada ao próximo passo."
      ],
      "cost": [
        "Service fees, financing costs and guarantee charges depend on the particular programme or provider.",
        "As taxas dos serviços, os custos de financiamento e os encargos com garantias dependem do programa ou da entidade responsável."
      ],
      "language_availability": [
        "Portuguese information page. Service languages were not verified.",
        "Página informativa em português. Os idiomas de atendimento não foram verificados."
      ],
      "geographic_availability": [
        "Cabo Verde. No São Vicente service point is claimed for this record.",
        "Cabo Verde. Não é indicado aqui qualquer ponto de atendimento em São Vicente."
      ],
      "eligibility": [
        "Focuses on micro, small and medium enterprises. Product-level eligibility is separate.",
        "Destina-se principalmente a micro, pequenas e médias empresas. Cada produto tem condições de elegibilidade próprias."
      ],
      "delivery_format": [
        "Online information and navigation to a coordinated support service.",
        "Informação online e encaminhamento para um serviço de apoio coordenado."
      ],
      "registration": [
        "Contact or apply through the responsible institution under that programme’s rules.",
        "Contacte a instituição responsável ou apresente-lhe a candidatura, de acordo com as regras do respetivo programa."
      ],
      "recognition": [
        "Not applicable. This is a business-support gateway.",
        "Não aplicável. Trata-se de um recurso de acesso a serviços de apoio aos negócios."
      ],
      "visible_caveat": [
        "Check eligibility, costs and terms with the responsible institution. Financing and guarantees require separate approval.",
        "Confirme as condições de elegibilidade, os custos e os termos junto da instituição responsável. O financiamento e as garantias exigem aprovação separada."
      ]
    },
    "brand": "Pró-Garante",
    "price": "",
    "meta": [
      [
        "Business support information",
        "Informação sobre apoio aos negócios"
      ]
    ]
  },
  {
    "id": "CV-009",
    "c": 3,
    "i": 14,
    "url": "https://www.proempresa.cv/index.php/pt/",
    "values": {
      "title": [
        "Pró Empresa Business Support",
        "Pró Empresa — Apoio aos negócios"
      ],
      "card_summary": [
        "Explore business-development services and support programmes in Cabo Verde.",
        "Conheça os serviços de desenvolvimento empresarial e os programas de apoio em Cabo Verde."
      ],
      "detail_description": [
        "Pró Empresa helps entrepreneurs and businesses navigate technical assistance and business-support programmes. Its contact page lists a São Vicente office.",
        "A Pró Empresa ajuda empreendedores e empresas a encontrar formas de aceder à assistência técnica e aos programas de apoio aos negócios. A sua página de contactos indica um escritório em São Vicente."
      ],
      "cost": [
        "Fees and financing terms vary by programme. No overall price verified.",
        "Os custos e as condições de financiamento variam consoante o programa. Não foi verificado um preço geral."
      ],
      "language_availability": [
        "Portuguese information pages. Service language beyond the website is unverified.",
        "Páginas informativas em português. O idioma dos serviços para além do site não foi verificado."
      ],
      "geographic_availability": [
        "Cabo Verde. São Vicente office listed.",
        "Cabo Verde. Está indicado um escritório em São Vicente."
      ],
      "eligibility": [
        "Entrepreneurs and businesses. Each programme sets its own eligibility.",
        "Empreendedores e empresas. Cada programa estabelece as suas próprias condições de elegibilidade."
      ],
      "delivery_format": [
        "Online information and local contact routes.",
        "Informação online e vias de contacto local."
      ],
      "registration": [
        "Contact the institute or follow the requirements for the individual programme.",
        "Contacte o instituto ou siga os requisitos do programa em questão."
      ],
      "recognition": [
        "Not applicable at gateway level.",
        "Não aplicável ao portal de acesso a serviços."
      ],
      "visible_caveat": [
        "Check the programme’s current eligibility, fees and application dates. Funding is subject to approval.",
        "Confirme as condições atuais de elegibilidade, os custos e as datas de candidatura do programa. O financiamento está sujeito a aprovação."
      ]
    },
    "brand": "Pró Empresa",
    "price": "",
    "meta": [
      [
        "Cabo Verde business support",
        "Apoio aos negócios em Cabo Verde"
      ],
      [
        "São Vicente office listed",
        "Escritório indicado em São Vicente"
      ]
    ]
  },
  {
    "id": "UNI-043",
    "c": 1,
    "i": 8,
    "url": "https://www.life-global.org/course/21-basics-of-finance",
    "values": {
      "card_summary": [
        "Learn the basic numbers behind a profitable business.",
        "Conheça os números fundamentais de um negócio rentável."
      ],
      "detail_description": [
        "Explore how business costs and revenue affect profit and use basic calculations to make financial decisions.",
        "Explore de que forma os custos e as receitas de um negócio afetam o lucro e utilize cálculos básicos para tomar decisões financeiras."
      ],
      "learning_outcomes": [
        "Distinguish costs and revenue and apply basic profit calculations.",
        "Distinguir custos e receitas e aplicar cálculos básicos do lucro."
      ],
      "audience": [
        "Learners developing practical small-business skills.",
        "Pessoas que pretendam desenvolver competências práticas para pequenos negócios."
      ],
      "duration": [
        "Up to 60 minutes",
        "Até 60 minutos"
      ],
      "cost": [
        "Free course and free Certificate of Completion.",
        "Curso gratuito com certificado de conclusão gratuito."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "English edition verified",
        "Edição em inglês verificada"
      ],
      "geography": [
        "HP LIFE describes the programme as worldwide.",
        "A HP LIFE apresenta o programa como sendo de âmbito mundial."
      ],
      "eligibility": [
        "Public HP LIFE learning offer. No specific prerequisite found on this course page.",
        "Oferta de formação da HP LIFE aberta ao público. Não foi identificado nenhum pré-requisito específico na página deste curso."
      ],
      "registration": [
        "Create or sign in to a free HP LIFE account, then enroll on the provider site.",
        "Crie uma conta gratuita na HP LIFE ou inicie sessão e, depois, inscreva-se no site da entidade responsável."
      ],
      "recognition": [
        "Free Certificate of Completion after finishing the course. HP LIFE says its certificates are not accredited.",
        "Certificado de conclusão gratuito após terminar o curso. A HP LIFE indica que os seus certificados não são acreditados."
      ],
      "visible_caveat": [
        "HP LIFE lists up to 60 minutes. Complete all required lessons and any course survey for the certificate.",
        "A HP LIFE indica uma duração de até 60 minutos. Para obter o certificado, conclua todas as lições obrigatórias e responda ao eventual questionário do curso."
      ],
      "title": [
        "Basics of Finance",
        "Noções básicas de finanças"
      ]
    },
    "brand": "HP Foundation / HP LIFE",
    "price": "free",
    "kind": "course",
    "minutes": 60,
    "parent": "UNI-001"
  },
  {
    "id": "UNI-044",
    "c": 1,
    "i": 14,
    "url": "https://learn.microsoft.com/pt-br/training/modules/get-started-with-power-bi/",
    "values": {
      "card_summary": [
        "A 21-minute introduction to Power BI reports and dashboards.",
        "Uma introdução de 21 minutos aos relatórios e painéis do Power BI."
      ],
      "detail_description": [
        "Explore the main parts of Power BI, how they fit together and how to use the Power BI service. The module includes a short knowledge check.",
        "Explore os principais componentes do Power BI, a forma como se articulam e como utilizar o serviço Power BI. O módulo inclui uma breve verificação de conhecimentos."
      ],
      "learning_outcomes": [
        "Identify Power BI components and understand how they support interactive reporting.",
        "Identificar os componentes do Power BI e compreender como permitem elaborar relatórios interativos."
      ],
      "audience": [
        "Beginners exploring data and reporting.",
        "Iniciantes na exploração de dados e na elaboração de relatórios."
      ],
      "duration": [
        "21 minutes",
        "21 minutos"
      ],
      "cost": [
        "Free Microsoft Learn module.",
        "Módulo gratuito da Microsoft Learn."
      ],
      "format": [
        "Online, self-paced module.",
        "Módulo online, ao seu ritmo."
      ],
      "language": [
        "Brazilian Portuguese and English editions verified",
        "Edições em português do Brasil e em inglês verificadas"
      ],
      "geography": [
        "Training content available online to interested learners. Cabo Verde sign-in was not tested.",
        "Conteúdos de formação disponíveis online para os interessados. O início de sessão a partir de Cabo Verde não foi testado."
      ],
      "eligibility": [
        "Beginner module. Check the provider for the knowledge and tools listed for any follow-on exercise.",
        "Módulo para iniciantes. Consulte a entidade responsável para saber que conhecimentos e ferramentas são indicados para eventuais exercícios posteriores."
      ],
      "registration": [
        "A profile is optional for reading. Sign in if you want progress tracking.",
        "O perfil é facultativo para consultar os conteúdos. Inicie sessão se quiser acompanhar o seu progresso."
      ],
      "recognition": [
        "Includes a knowledge check. No course certificate verified.",
        "Inclui uma verificação de conhecimentos. Não foi verificado nenhum certificado do curso."
      ],
      "visible_caveat": [
        "This is an introductory module. Microsoft certifications and exams are separate.",
        "Trata-se de um módulo introdutório. As certificações e os exames da Microsoft são distintos deste módulo."
      ],
      "title": [
        "Get started with Power BI",
        "Primeiros passos com o Power BI"
      ]
    },
    "brand": "Microsoft Learn",
    "price": "free",
    "kind": "module",
    "minutes": 21,
    "parent": "UNI-002"
  },
  {
    "id": "UNI-045",
    "c": 1,
    "i": 11,
    "url": "https://www.open.edu/openlearn/science-maths-technology/data-analysis-visualisations-excel/",
    "values": {
      "card_summary": [
        "Use Excel visualisations to interpret data and support decisions.",
        "Utilize visualizações no Excel para interpretar dados e apoiar decisões."
      ],
      "detail_description": [
        "Work through a free OpenLearn course on using Microsoft Excel to visualise data and make decisions systematically. Access to Excel is needed for comparable hands-on practice.",
        "Siga um curso gratuito da OpenLearn sobre a utilização do Microsoft Excel para visualizar dados e tomar decisões de forma sistemática. É necessário ter acesso ao Excel para realizar exercícios práticos semelhantes."
      ],
      "learning_outcomes": [
        "Create and interpret Excel visualisations and use them to explore a decision.",
        "Criar e interpretar visualizações no Excel e utilizá-las para analisar uma decisão."
      ],
      "audience": [
        "Learners developing practical spreadsheet and data-analysis skills.",
        "Pessoas que pretendam desenvolver competências práticas em folhas de cálculo e análise de dados."
      ],
      "duration": [
        "6 hours",
        "6 horas"
      ],
      "cost": [
        "Free course and free Statement of Participation for qualifying completion. Excel access is separate.",
        "Curso gratuito e declaração de participação gratuita para quem cumpra os requisitos de conclusão. O acesso ao Excel é separado."
      ],
      "format": [
        "Online, self-directed course.",
        "Curso online de aprendizagem autónoma."
      ],
      "language": [
        "English course verified",
        "Curso em inglês verificado"
      ],
      "geography": [
        "Public online viewing. Cabo Verde account enrollment was not tested.",
        "Consulta pública online. A inscrição com uma conta a partir de Cabo Verde não foi testada."
      ],
      "eligibility": [
        "Public OpenLearn course. Access to Microsoft Excel is relevant for following the examples.",
        "Curso da OpenLearn aberto ao público. O acesso ao Microsoft Excel é relevante para acompanhar os exemplos."
      ],
      "registration": [
        "Browse the course without an account. Sign in and enroll for progress tracking, full quizzes and activities, and the Statement.",
        "Consulte o curso sem conta. Inicie sessão e inscreva-se para acompanhar o progresso, aceder a todos os questionários e atividades e obter a declaração de participação."
      ],
      "recognition": [
        "Free Statement of Participation for qualifying completion. It carries no formal academic credit.",
        "Declaração de participação gratuita para quem cumpra os requisitos de conclusão. Não confere créditos académicos formais."
      ],
      "visible_caveat": [
        "The course is free. Excel access is separate, and the Statement of Participation does not carry formal academic credit.",
        "O curso é gratuito. O acesso ao Excel é separado e a declaração de participação não confere créditos académicos formais."
      ],
      "title": [
        "Data analysis: visualisations in Excel",
        "Análise de dados: visualizações no Excel"
      ]
    },
    "brand": "The Open University / OpenLearn",
    "price": "free",
    "kind": "course",
    "minutes": 360,
    "parent": "UNI-030"
  },
  {
    "id": "UNI-006",
    "c": 1,
    "i": 13,
    "url": "https://www.skills.google/course_templates/536?locale=pt_BR",
    "values": {
      "card_summary": [
        "Explore what generative AI does, how it fits within machine learning, and examples of tools and uses.",
        "Uma introdução de cerca de 45 minutos à inteligência artificial generativa e às suas diferenças em relação à aprendizagem automática tradicional."
      ],
      "detail_description": [
        "Explore what generative AI does, how it fits within machine learning, and examples of tools and uses. The provider course includes short tests.",
        "Explore o que a inteligência artificial generativa faz, como se enquadra na aprendizagem automática e exemplos de ferramentas e utilizações. O curso da entidade responsável inclui pequenos testes."
      ],
      "learning_outcomes": [
        "Explain basic generative AI concepts and recognise examples and limitations.",
        "Explicar conceitos básicos de inteligência artificial generativa e reconhecer exemplos e limitações."
      ],
      "audience": [
        "Beginners exploring generative AI.",
        "Iniciantes na exploração da inteligência artificial generativa."
      ],
      "duration": [
        "About 45 minutes",
        "Cerca de 45 minutos"
      ],
      "cost": [
        "Google Cloud lists this course at no cost. Labs and subscriptions elsewhere on Google Skills may have separate terms.",
        "A Google Cloud indica que este curso é gratuito. Os laboratórios e as subscrições noutras áreas da Google Skills podem ter condições próprias."
      ],
      "format": [
        "Online, self-paced introductory course.",
        "Curso introdutório online, ao seu ritmo."
      ],
      "language": [
        "Brazilian Portuguese and English editions verified",
        "Edições em português do Brasil e em inglês verificadas"
      ],
      "geography": [
        "Online. Cabo Verde logged-in access was not tested.",
        "Online. O acesso com sessão iniciada a partir de Cabo Verde não foi testado."
      ],
      "eligibility": [
        "Introductory. No specific prerequisite verified.",
        "Curso introdutório. Não foi verificado nenhum pré-requisito específico."
      ],
      "registration": [
        "Sign in or join Google Skills to start or track completion.",
        "Inicie sessão ou registe-se na Google Skills para começar ou acompanhar a conclusão do curso."
      ],
      "recognition": [
        "The course page advertises a badge. Do not equate it with a multi-course skill badge or certification exam.",
        "A página do curso anuncia um distintivo (badge). Não deve ser confundido com um distintivo de competências (skill badge) que abranja vários cursos nem a um exame de certificação."
      ],
      "visible_caveat": [
        "Google lists this course at no cost. Other Google Skills labs and credentials may have separate requirements.",
        "A Google indica que este curso é gratuito. Outros laboratórios e credenciais da Google Skills podem ter requisitos próprios."
      ],
      "title": [
        "Introduction to Generative AI",
        "Introdução à inteligência artificial generativa"
      ]
    },
    "brand": "Google Cloud Skills Boost",
    "price": "free",
    "kind": "course",
    "minutes": 45,
    "parent": null
  },
  {
    "id": "UNI-046",
    "c": 1,
    "i": 9,
    "url": "https://www.life-global.org/pt/course/41-comunica%C3%A7%C3%A3o-de-neg%C3%B3cios",
    "values": {
      "card_summary": [
        "Improve how you communicate in business settings.",
        "Melhore a sua forma de comunicar em contextos empresariais."
      ],
      "detail_description": [
        "Learn why clear business communication matters and build a simple framework for organising workplace messages.",
        "Aprenda por que razão a comunicação clara nos negócios é importante e desenvolva um método simples para organizar mensagens no local de trabalho."
      ],
      "learning_outcomes": [
        "Apply a basic framework to plan clearer business communication.",
        "Aplicar um método básico para planear uma comunicação mais clara nos negócios."
      ],
      "audience": [
        "Learners developing practical small-business skills.",
        "Pessoas que pretendam desenvolver competências práticas para pequenos negócios."
      ],
      "duration": [
        "Up to 60 minutes",
        "Até 60 minutos"
      ],
      "cost": [
        "Free course and free Certificate of Completion.",
        "Curso gratuito com certificado de conclusão gratuito."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "Portuguese",
        "Português"
      ],
      "geography": [
        "HP LIFE describes the programme as worldwide.",
        "A HP LIFE apresenta o programa como sendo de âmbito mundial."
      ],
      "eligibility": [
        "Public HP LIFE learning offer. No specific prerequisite found on this course page.",
        "Oferta de formação da HP LIFE aberta ao público. Não foi identificado nenhum pré-requisito específico na página deste curso."
      ],
      "registration": [
        "Create or sign in to a free HP LIFE account, then enroll on the provider site.",
        "Crie uma conta gratuita na HP LIFE ou inicie sessão e, depois, inscreva-se no site da entidade responsável."
      ],
      "recognition": [
        "Free Certificate of Completion after finishing the course. HP LIFE says its certificates are not accredited.",
        "Certificado de conclusão gratuito após terminar o curso. A HP LIFE indica que os seus certificados não são acreditados."
      ],
      "visible_caveat": [
        "HP LIFE lists up to 60 minutes. Complete all required lessons and any course survey for the certificate.",
        "A HP LIFE indica uma duração de até 60 minutos. Para obter o certificado, conclua todas as lições obrigatórias e responda ao eventual questionário do curso."
      ],
      "title": [
        "Business Communication",
        "Comunicação de negócios"
      ]
    },
    "brand": "HP Foundation / HP LIFE",
    "price": "free",
    "kind": "course",
    "minutes": 60,
    "parent": "UNI-001"
  },
  {
    "id": "UNI-047",
    "c": 1,
    "i": 9,
    "url": "https://learn.microsoft.com/pt-br/training/modules/introduction-to-collaborating-microsoft-teams/",
    "values": {
      "card_summary": [
        "Learn where Microsoft Teams can help your team work together.",
        "Descubra em que situações o Microsoft Teams pode ajudar a sua equipa a trabalhar em conjunto."
      ],
      "detail_description": [
        "Explore Teams collaboration features and choose when to use them.",
        "Explore as funcionalidades de colaboração do Teams e escolha quando as utilizar."
      ],
      "learning_outcomes": [
        "Identify collaboration features and choose suitable ways to work together.",
        "Identificar funcionalidades de colaboração e escolher formas adequadas de trabalhar em conjunto."
      ],
      "audience": [
        "Beginners who already know the basics of Teams.",
        "Iniciantes que já conhecem as noções básicas do Teams."
      ],
      "duration": [
        "25 minutes",
        "25 minutos"
      ],
      "cost": [
        "Free learning module.",
        "Módulo de aprendizagem gratuito."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "Brazilian Portuguese edition.",
        "Edição em português do Brasil."
      ],
      "geography": [
        "Public online module.",
        "Módulo online de acesso público."
      ],
      "eligibility": [
        "Microsoft lists familiarity with Teams.",
        "A Microsoft indica a familiaridade com o Teams como requisito."
      ],
      "registration": [
        "Browse learning materials without an account. Sign in for assessment and progress tracking.",
        "Consulte os materiais de aprendizagem sem criar uma conta. Inicie sessão para realizar a avaliação e acompanhar o progresso."
      ],
      "visible_caveat": [
        "Completing the module does not confer a Microsoft certification.",
        "A conclusão do módulo não confere uma certificação da Microsoft."
      ],
      "title": [
        "Introduction to collaborating with Microsoft Teams",
        "Introdução à colaboração com o Microsoft Teams"
      ]
    },
    "brand": "Microsoft Learn",
    "price": "free",
    "kind": "module",
    "minutes": 25,
    "parent": "UNI-002"
  },
  {
    "id": "UNI-048",
    "c": 1,
    "i": 11,
    "url": "https://www.open.edu/openlearn/education-development/succeed-the-workplace",
    "values": {
      "card_summary": [
        "Prepare a CV, practise interviews and plan your next career move.",
        "Prepare um currículo, pratique para entrevistas e planeie o seu próximo passo profissional."
      ],
      "detail_description": [
        "Explore career options and practise writing job applications, preparing for interviews and settling into a new role.",
        "Explore opções de carreira e pratique a preparação de candidaturas a emprego e de entrevistas, bem como a adaptação a uma nova função."
      ],
      "learning_outcomes": [
        "Draft a stronger CV and application, and prepare for common interview formats.",
        "Elaborar um currículo e uma candidatura mais eficazes e preparar-se para os formatos de entrevista mais comuns."
      ],
      "audience": [
        "Jobseekers, career changers and people returning to work.",
        "Pessoas à procura de emprego, em mudança de carreira ou a regressar ao trabalho."
      ],
      "duration": [
        "24 hours",
        "24 horas"
      ],
      "cost": [
        "Free course, Statement of Participation and digital badge for qualifying completion.",
        "Curso gratuito, com declaração de participação e distintivo digital gratuitos para quem cumpra os requisitos de conclusão."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "English.",
        "Inglês."
      ],
      "geography": [
        "Public online course.",
        "Curso online de acesso público."
      ],
      "registration": [
        "Browse public materials. Sign in and enroll for progress tracking, quizzes and recognition.",
        "Consulte os materiais públicos. Inicie sessão e inscreva-se para acompanhar o progresso, realizar os questionários e obter o reconhecimento."
      ],
      "recognition": [
        "Free Statement of Participation and digital badge for eligible completion.",
        "Declaração de participação e distintivo digital gratuitos para quem cumpra os requisitos de conclusão."
      ],
      "visible_caveat": [
        "Badge requires completion and passing the required quizzes. The badge and Statement carry no formal academic credit.",
        "Para obter o distintivo, é necessário concluir o curso e obter aprovação nos questionários obrigatórios. O distintivo e a declaração de participação não conferem créditos académicos formais."
      ],
      "title": [
        "Succeed in the workplace",
        "Ter sucesso no local de trabalho"
      ]
    },
    "brand": "The Open University / OpenLearn",
    "price": "free",
    "kind": "course",
    "minutes": 1440,
    "parent": "UNI-030"
  },
  {
    "id": "UNI-049",
    "c": 1,
    "i": 8,
    "url": "https://academy.hubspot.com/pt/courses/inbound-marketing",
    "values": {
      "card_summary": [
        "Build content around what your customers need at each stage of buying.",
        "Crie conteúdos com base nas necessidades dos seus clientes em cada etapa do processo de compra."
      ],
      "detail_description": [
        "Learn to plan content, attract leads and use segmentation and campaign feedback to refine your marketing.",
        "Aprenda a planear conteúdos, atrair potenciais clientes e utilizar a segmentação e o feedback das campanhas para aperfeiçoar as suas ações de marketing."
      ],
      "learning_outcomes": [
        "Plan relevant content, match it to the buyer journey and assess outreach activity.",
        "Planear conteúdos relevantes, adequá-los às diferentes etapas do processo de compra e avaliar as ações de contacto com o público."
      ],
      "audience": [
        "Small-business owners and people learning digital marketing.",
        "Proprietários de pequenos negócios e pessoas que pretendam aprender marketing digital."
      ],
      "duration": [
        "4 hours 54 minutes",
        "4 horas e 54 minutos"
      ],
      "cost": [
        "Free course and HubSpot Academy certification pathway.",
        "Curso gratuito e percurso de certificação da HubSpot Academy."
      ],
      "format": [
        "Online, on-demand.",
        "Online, disponível a qualquer momento."
      ],
      "language": [
        "Portuguese edition. English edition also available.",
        "Edição em português. Também está disponível uma edição em inglês."
      ],
      "geography": [
        "Public online course.",
        "Curso online de acesso público."
      ],
      "registration": [
        "Use a free HubSpot Academy account.",
        "Utilize uma conta gratuita na HubSpot Academy."
      ],
      "recognition": [
        "HubSpot Academy certification is available after meeting the provider requirements.",
        "A certificação da HubSpot Academy está disponível após o cumprimento dos requisitos da entidade responsável."
      ],
      "visible_caveat": [
        "The listed time is for the Portuguese edition. Certification requirements apply.",
        "O tempo indicado corresponde à edição em português. Aplicam-se os requisitos de certificação."
      ],
      "title": [
        "Inbound Marketing",
        "Marketing de atração (inbound marketing)"
      ]
    },
    "brand": "HubSpot Academy",
    "price": "free",
    "kind": "course",
    "minutes": 294,
    "parent": null
  },
  {
    "id": "UNI-026",
    "c": 1,
    "i": 2,
    "url": "https://www.coursera.org/learn/media",
    "values": {
      "card_summary": [
        "Practise English while learning to assess news, advertising and social media.",
        "Pratique inglês enquanto aprende a avaliar notícias, publicidade e conteúdos das redes sociais."
      ],
      "detail_description": [
        "Compare types of media, build vocabulary and evaluate the messages and audiences behind everyday media.",
        "Compare diferentes tipos de meios de comunicação, desenvolva o vocabulário e avalie as mensagens e os públicos a que se dirigem os conteúdos mediáticos do dia a dia."
      ],
      "learning_outcomes": [
        "Recognize media formats and develop English vocabulary for discussing them.",
        "Reconhecer formatos mediáticos e desenvolver vocabulário em inglês para falar sobre eles."
      ],
      "audience": [
        "Non-native English speakers interested in media literacy.",
        "Pessoas cuja língua materna não é o inglês e que têm interesse em literacia mediática."
      ],
      "duration": [
        "4 weeks at 10 hours per week",
        "4 semanas, a 10 horas por semana"
      ],
      "cost": [
        "The provider lists a free full-course option without a certificate. An optional certificate is available by purchase or eligible financial aid.",
        "A entidade responsável indica uma opção gratuita de acesso ao curso completo, sem certificado. Está disponível um certificado facultativo mediante pagamento ou apoio financeiro para quem reúna as condições de elegibilidade."
      ],
      "format": [
        "Online, flexible schedule.",
        "Online, com horário flexível."
      ],
      "language": [
        "Taught in English. Additional language support does not establish Portuguese instruction.",
        "Ensino em inglês. O apoio linguístico adicional não comprova a existência de ensino em português."
      ],
      "geography": [
        "Online.",
        "Online."
      ],
      "eligibility": [
        "Designed for non-native English speakers.",
        "Destina-se a pessoas cuja língua materna não é o inglês."
      ],
      "registration": [
        "Sign in and select the full course without a certificate for the free route.",
        "Inicie sessão e selecione a opção de curso completo sem certificado para aceder gratuitamente."
      ],
      "recognition": [
        "Optional Coursera certificate through purchase or eligible financial aid.",
        "Certificado facultativo da Coursera, mediante pagamento ou apoio financeiro para quem reúna as condições de elegibilidade."
      ],
      "visible_caveat": [
        "Recheck the full-course option at enrollment. The four-week schedule and weekly estimate are separate.",
        "Confirme novamente a opção de acesso ao curso completo no momento da inscrição. O calendário de quatro semanas e a estimativa semanal são distintos."
      ],
      "title": [
        "English for Media Literacy",
        "Inglês para a literacia mediática"
      ]
    },
    "brand": "University of Pennsylvania on Coursera",
    "price": "free",
    "kind": "course",
    "minutes": null,
    "parent": null
  },
  {
    "id": "UNI-050",
    "c": 1,
    "i": 13,
    "url": "https://www.netacad.com/courses/digital-awareness?courseLang=pt-PT",
    "values": {
      "title": [
        "Digital Awareness",
        "Consciência digital"
      ],
      "card_summary": [
        "Build everyday digital skills for home, study and work.",
        "Desenvolva competências digitais para o dia a dia, em casa, no estudo e no trabalho."
      ],
      "detail_description": [
        "Practise searching online, managing personal data, protecting accounts and troubleshooting common device or connection problems.",
        "Pratique a pesquisa online, a gestão de dados pessoais, a proteção de contas e a resolução de problemas comuns de dispositivos ou de ligação."
      ],
      "learning_outcomes": [
        "Search more effectively, create stronger passwords and recognize common online threats.",
        "Pesquisar de forma mais eficaz, criar palavras-passe mais seguras e reconhecer ameaças online comuns."
      ],
      "audience": [
        "People getting started with digital tools.",
        "Pessoas que estão a dar os primeiros passos na utilização de ferramentas digitais."
      ],
      "duration": [
        "6 hours",
        "6 horas"
      ],
      "cost": [
        "Free course. OpenEDG exams are optional and paid.",
        "Curso gratuito. Os exames da OpenEDG são facultativos e pagos."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "European Portuguese edition.",
        "Edição em português europeu."
      ],
      "geography": [
        "Online.",
        "Online."
      ],
      "registration": [
        "Use a Cisco Networking Academy account to start and track progress.",
        "Utilize uma conta da Cisco Networking Academy para começar e acompanhar o progresso."
      ],
      "recognition": [
        "Course badge available after meeting Cisco’s requirements.",
        "Distintivo do curso disponível para quem cumpra os requisitos da Cisco."
      ],
      "visible_caveat": [
        "The course badge is separate from OpenEDG certification. The selected edition uses European Portuguese.",
        "O distintivo do curso é distinto da certificação da OpenEDG. A edição selecionada é em português europeu."
      ]
    },
    "brand": "Cisco Networking Academy",
    "price": "free",
    "kind": "course",
    "minutes": 360,
    "parent": null
  },
  {
    "id": "UNI-051",
    "c": 1,
    "i": 9,
    "url": "https://academy.hubspot.com/pt/lessons/customer-success-and-account-health-checks",
    "values": {
      "title": [
        "Customer Success and Account Health Checks",
        "Sucesso do cliente e avaliação do estado das contas"
      ],
      "card_summary": [
        "Learn to spot signs that a customer account may need attention.",
        "Aprenda a identificar sinais de que uma conta de cliente pode precisar de atenção."
      ],
      "detail_description": [
        "Explore customer account reviews and how HubSpot tools can help a team follow up before problems grow.",
        "Explore a avaliação das contas de clientes e a forma como as ferramentas da HubSpot podem ajudar uma equipa a dar seguimento aos casos antes que os problemas se agravem."
      ],
      "learning_outcomes": [
        "Identify why account health checks matter and how to organize follow-up.",
        "Identificar a importância de avaliar o estado das contas de clientes e saber como organizar o acompanhamento."
      ],
      "audience": [
        "Customer success teams and small businesses managing ongoing client relationships.",
        "Equipas de sucesso do cliente e pequenos negócios que gerem relações contínuas com clientes."
      ],
      "duration": [
        "18 minutes",
        "18 minutos"
      ],
      "cost": [
        "Free lesson. Some tools shown may require a paid HubSpot plan.",
        "Lição gratuita. Algumas ferramentas apresentadas podem exigir um plano pago da HubSpot."
      ],
      "format": [
        "Online, on demand.",
        "Online, disponível a qualquer momento."
      ],
      "language": [
        "Portuguese edition.",
        "Edição em português."
      ],
      "geography": [
        "Online.",
        "Online."
      ],
      "registration": [
        "Create or sign in to a free HubSpot Academy account.",
        "Crie uma conta gratuita na HubSpot Academy ou inicie sessão."
      ],
      "visible_caveat": [
        "The 18-minute estimate applies to the Portuguese edition. The lesson demonstrates Professional features.",
        "A estimativa de 18 minutos corresponde à edição em português. A lição demonstra funcionalidades Professional."
      ]
    },
    "brand": "HubSpot Academy",
    "price": "free",
    "kind": "lesson",
    "minutes": 18,
    "parent": null
  },
  {
    "id": "UNI-009",
    "c": 1,
    "i": 1,
    "url": "https://www.nau.edu.pt/pt/curso/quero-ser-digital/",
    "values": {
      "title": [
        "Get Started with Digital Skills",
        "Introdução às competências digitais"
      ],
      "card_summary": [
        "Explore how digital skills can help you at work and in everyday life.",
        "Descubra como as competências digitais podem ajudar no trabalho e no dia a dia."
      ],
      "detail_description": [
        "Learn how people and businesses use digital tools and consider basic safety and responsible use. The course also introduces Academia Portugal Digital.",
        "Aprenda como as pessoas e as empresas utilizam ferramentas digitais e reflita sobre noções básicas de segurança e utilização responsável. O curso apresenta também a Academia Portugal Digital."
      ],
      "learning_outcomes": [
        "Explain why digital skills matter and identify ways to continue learning.",
        "Explicar a importância das competências digitais e identificar formas de continuar a aprender."
      ],
      "audience": [
        "Beginners who want to use digital tools more confidently.",
        "Iniciantes que pretendam utilizar ferramentas digitais com maior confiança."
      ],
      "duration": [
        "2 hours",
        "2 horas"
      ],
      "cost": [
        "Course participation price is unverified. NAU issues its standard Certificate of Participation free of charge after successful completion.",
        "O preço de participação no curso não foi verificado. A NAU emite gratuitamente o seu certificado de participação padrão após a conclusão do curso com aproveitamento."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "Portuguese.",
        "Português."
      ],
      "geography": [
        "Online from a Portuguese provider.",
        "Online, através de uma entidade portuguesa."
      ],
      "registration": [
        "Use a NAU account to enrol. The registration form offers email and password and lists Cabo Verde as a country of residence.",
        "Utilize uma conta na NAU para se inscrever. O formulário de registo permite utilizar um endereço de correio eletrónico e uma palavra-passe e inclui Cabo Verde na lista de países de residência."
      ],
      "recognition": [
        "Free NAU Certificate of Participation after successful completion.",
        "Certificado de participação gratuito da NAU após a conclusão do curso com aproveitamento."
      ],
      "visible_caveat": [
        "The course introduces Portuguese services. The course-specific price and enrolment from Cabo Verde have not been independently confirmed.",
        "O curso apresenta serviços portugueses. O preço específico do curso e a inscrição a partir de Cabo Verde não foram confirmados de forma independente."
      ]
    },
    "brand": "NAU",
    "price": "",
    "kind": "course",
    "minutes": 120,
    "parent": null
  },
  {
    "id": "UNI-052",
    "c": 1,
    "i": 8,
    "url": "https://learn.saylor.org/course/prdv102",
    "values": {
      "title": [
        "Resume Writing",
        "Elaboração de currículos"
      ],
      "card_summary": [
        "Write a résumé that shows how your experience fits a job.",
        "Elabore um currículo que mostre de que forma a sua experiência se adequa a um emprego."
      ],
      "detail_description": [
        "Review résumé formats and learn how to tailor a résumé for a particular employer or job opening.",
        "Conheça diferentes formatos de currículo e aprenda a adaptá-lo a uma entidade empregadora ou oferta de emprego específica."
      ],
      "learning_outcomes": [
        "Match your résumé to a role and describe relevant skills and accomplishments.",
        "Adequar o currículo a uma função e descrever competências e resultados relevantes."
      ],
      "audience": [
        "Jobseekers and people considering a career change.",
        "Pessoas à procura de emprego ou que ponderam mudar de carreira."
      ],
      "duration": [
        "About 8 hours",
        "Cerca de 8 horas"
      ],
      "cost": [
        "Free course, final exam and Course Completion Certificate.",
        "Curso, exame final e certificado de conclusão gratuitos."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "English.",
        "Inglês."
      ],
      "geography": [
        "Online.",
        "Online."
      ],
      "registration": [
        "Create a free Saylor account and enrol to take the final exam.",
        "Crie uma conta gratuita na Saylor e inscreva-se no curso para realizar o exame final."
      ],
      "recognition": [
        "Free Course Completion Certificate after passing the final exam.",
        "Certificado de conclusão gratuito após aprovação no exame final."
      ],
      "visible_caveat": [
        "Score at least 70% on the final exam. The provider allows retakes after a seven-day wait.",
        "Obtenha pelo menos 70% no exame final. A entidade responsável permite repetir o exame após um período de espera de sete dias."
      ]
    },
    "brand": "Saylor University",
    "price": "free",
    "kind": "course",
    "minutes": 480,
    "parent": null
  },
  {
    "id": "UNI-053",
    "c": 1,
    "i": 9,
    "url": "https://learn.saylor.org/course/prdv103",
    "values": {
      "title": [
        "Interviewing Skills",
        "Competências para entrevistas de emprego"
      ],
      "card_summary": [
        "Prepare for a job interview and practise presenting your strengths.",
        "Prepare-se para uma entrevista de emprego e pratique a apresentação dos seus pontos fortes."
      ],
      "detail_description": [
        "Learn interview preparation, practice techniques, different interview formats and basic negotiation.",
        "Aprenda a preparar-se para entrevistas e conheça técnicas de prática, diferentes formatos de entrevista e noções básicas de negociação."
      ],
      "learning_outcomes": [
        "Prepare interview answers, adapt to different interview formats and consider how to discuss an offer.",
        "Preparar respostas para entrevistas, adaptar-se a diferentes formatos e considerar como discutir uma oferta de emprego."
      ],
      "audience": [
        "Jobseekers and people considering a career change.",
        "Pessoas à procura de emprego ou que ponderam mudar de carreira."
      ],
      "duration": [
        "About 4 hours",
        "Cerca de 4 horas"
      ],
      "cost": [
        "Free course, final exam and Course Completion Certificate.",
        "Curso, exame final e certificado de conclusão gratuitos."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "English.",
        "Inglês."
      ],
      "geography": [
        "Online.",
        "Online."
      ],
      "registration": [
        "Create a free Saylor account and enrol to take the final exam.",
        "Crie uma conta gratuita na Saylor e inscreva-se no curso para realizar o exame final."
      ],
      "recognition": [
        "Free Course Completion Certificate after passing the final exam.",
        "Certificado de conclusão gratuito após aprovação no exame final."
      ],
      "visible_caveat": [
        "Score at least 70% on the final exam. The provider allows retakes after a seven-day wait.",
        "Obtenha pelo menos 70% no exame final. A entidade responsável permite repetir o exame após um período de espera de sete dias."
      ]
    },
    "brand": "Saylor University",
    "price": "free",
    "kind": "course",
    "minutes": 240,
    "parent": null
  },
  {
    "id": "UNI-054",
    "c": 1,
    "i": 14,
    "url": "https://www.skills.google/course_templates/905?locale=pt_BR",
    "values": {
      "title": [
        "Gemini in Google Sheets",
        "Gemini no Google Sheets"
      ],
      "card_summary": [
        "Use Gemini to organize spreadsheet data, draft formulas and explore results.",
        "Utilize o Gemini para organizar dados de folhas de cálculo, elaborar fórmulas e explorar resultados."
      ],
      "detail_description": [
        "Explore how Gemini in Google Sheets can structure raw data, suggest formulas and help create charts.",
        "Explore como o Gemini no Google Sheets pode estruturar dados em bruto, sugerir fórmulas e ajudar a criar gráficos."
      ],
      "learning_outcomes": [
        "Identify ways to organize and analyse data in Sheets with Gemini.",
        "Identificar formas de organizar e analisar dados no Google Sheets com o Gemini."
      ],
      "audience": [
        "Spreadsheet users who want to try AI assistance.",
        "Utilizadores de folhas de cálculo que pretendam experimentar ferramentas de apoio baseadas em inteligência artificial."
      ],
      "duration": [
        "30 minutes",
        "30 minutos"
      ],
      "cost": [
        "Course participation and quiz access fees are unverified. Using the demonstrated Gemini features in your own spreadsheet requires an eligible Google Workspace or Google AI plan.",
        "Os custos de participação no curso e de acesso ao questionário não foram verificados. Para utilizar, nas suas próprias folhas de cálculo, as funcionalidades do Gemini demonstradas no curso, é necessário um plano elegível do Google Workspace ou do Google AI."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "Brazilian Portuguese edition.",
        "Edição em português do Brasil."
      ],
      "geography": [
        "Online.",
        "Online."
      ],
      "registration": [
        "Sign in to Google Skills to start the course, take the required quiz and track progress.",
        "Inicie sessão na Google Skills para começar o curso, responder ao questionário obrigatório e acompanhar o progresso."
      ],
      "visible_caveat": [
        "The course lists a required quiz. The public course page does not confirm the cost of completing the course or earning its advertised badge.",
        "O curso indica um questionário obrigatório. A página pública do curso não confirma o custo da sua conclusão nem o custo de obtenção do distintivo anunciado."
      ]
    },
    "brand": "Google Cloud Skills Boost",
    "price": "",
    "kind": "course",
    "minutes": 30,
    "parent": null
  },
  {
    "id": "UNI-055",
    "c": 1,
    "i": 8,
    "url": "https://www.life-global.org/pt/course/396-experi%C3%AAncia-do-cliente-(cx)-para-o-sucesso-dos-neg%C3%B3cios",
    "values": {
      "title": [
        "Customer experience (CX) for business success",
        "Experiência do cliente (CX) para o sucesso dos negócios"
      ],
      "card_summary": [
        "Find ways to improve customer interactions and build loyalty.",
        "Descubra formas de melhorar as interações com os clientes e promover a sua fidelização."
      ],
      "detail_description": [
        "Use customer feedback and basic data to understand customer needs and improve their experience.",
        "Utilize o feedback dos clientes e dados básicos para compreender as suas necessidades e melhorar a sua experiência."
      ],
      "learning_outcomes": [
        "Identify customer touchpoints and use feedback to propose improvements.",
        "Identificar os pontos de contacto com os clientes e utilizar o seu feedback para propor melhorias."
      ],
      "audience": [
        "Small-business owners and learners building practical business skills.",
        "Proprietários de pequenos negócios e pessoas que pretendam desenvolver competências práticas para os negócios."
      ],
      "duration": [
        "Up to 60 minutes",
        "Até 60 minutos"
      ],
      "cost": [
        "Free course and free Certificate of Completion.",
        "Curso gratuito com certificado de conclusão gratuito."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "Portuguese.",
        "Português."
      ],
      "geography": [
        "HP LIFE describes the programme as worldwide.",
        "A HP LIFE apresenta o programa como sendo de âmbito mundial."
      ],
      "registration": [
        "Create or sign in to a free HP LIFE account and enroll through the course page.",
        "Crie uma conta gratuita na HP LIFE ou inicie sessão e inscreva-se através da página do curso."
      ],
      "recognition": [
        "Free Certificate of Completion after qualifying completion.",
        "Certificado de conclusão gratuito para quem cumpra os requisitos de conclusão."
      ],
      "visible_caveat": [
        "Finish the required lessons and any required survey. The certificate is not accredited.",
        "Conclua todas as lições obrigatórias e responda a qualquer questionário exigido. O certificado não é acreditado."
      ]
    },
    "brand": "HP Foundation / HP LIFE",
    "price": "free",
    "kind": "course",
    "minutes": 60,
    "parent": "UNI-001"
  },
  {
    "id": "UNI-056",
    "c": 1,
    "i": 11,
    "url": "https://learn.microsoft.com/pt-br/training/modules/introduction-to-accessibility/",
    "values": {
      "title": [
        "Introduction to accessibility",
        "Introdução à acessibilidade"
      ],
      "card_summary": [
        "Learn how accessibility and assistive technology make digital tools easier to use.",
        "Aprenda como a acessibilidade e as tecnologias de apoio tornam as ferramentas digitais mais fáceis de utilizar."
      ],
      "detail_description": [
        "Explore disability, digital accessibility and examples of assistive technology.",
        "Explore o tema da deficiência, da acessibilidade digital e exemplos de tecnologias de apoio."
      ],
      "learning_outcomes": [
        "Explain basic accessibility concepts and how assistive technology supports independence.",
        "Explicar conceitos básicos de acessibilidade e como as tecnologias de apoio promovem a autonomia."
      ],
      "audience": [
        "Beginners who create or use digital resources.",
        "Iniciantes que criam ou utilizam recursos digitais."
      ],
      "duration": [
        "13 minutes",
        "13 minutos"
      ],
      "cost": [
        "Free learning module.",
        "Módulo de aprendizagem gratuito."
      ],
      "format": [
        "Online, self-paced.",
        "Online, ao seu ritmo."
      ],
      "language": [
        "Brazilian Portuguese edition.",
        "Edição em português do Brasil."
      ],
      "geography": [
        "Public online module.",
        "Módulo online de acesso público."
      ],
      "registration": [
        "Browse learning materials without an account. Sign in for assessment and progress tracking.",
        "Consulte os materiais de aprendizagem sem criar uma conta. Inicie sessão para realizar a avaliação e acompanhar o progresso."
      ],
      "visible_caveat": [
        "Completing the module does not confer a Microsoft certification.",
        "A conclusão do módulo não confere uma certificação da Microsoft."
      ]
    },
    "brand": "Microsoft Learn",
    "price": "free",
    "kind": "module",
    "minutes": 13,
    "parent": "UNI-002"
  },
  {
    "id": "UNI-057",
    "c": 1,
    "i": 9,
    "url": "https://www.escolavirtual.gov.br/cursos/como-conseguir-um-novo-emprego?origem_inscricao=catalogo",
    "values": {
      "title": [
        "How to Find a New Job",
        "Como conseguir um novo emprego"
      ],
      "card_summary": [
        "Build a résumé and prepare for interviews in Portuguese.",
        "Elabore um currículo e prepare-se para entrevistas em português."
      ],
      "detail_description": [
        "Learn how to write a résumé, search for vacancies, prepare for interviews and use LinkedIn during a job search.",
        "Aprenda a elaborar um currículo, procurar ofertas de emprego, preparar-se para entrevistas e utilizar o LinkedIn durante a procura de emprego."
      ],
      "learning_outcomes": [
        "Draft a résumé, plan a job search and prepare for an interview.",
        "Elaborar um currículo, planear a procura de emprego e preparar-se para uma entrevista."
      ],
      "audience": [
        "First-time jobseekers and people changing careers.",
        "Pessoas à procura do primeiro emprego ou em mudança de carreira."
      ],
      "duration": [
        "6 hours",
        "6 horas"
      ],
      "cost": [
        "Free course and free digital certificate for qualifying completion.",
        "Curso gratuito com certificado digital gratuito para quem cumpra os requisitos de conclusão."
      ],
      "format": [
        "Online. The provider advertises enrolment and immediate start.",
        "Online. A entidade responsável anuncia a possibilidade de inscrição e início imediato."
      ],
      "language": [
        "Brazilian Portuguese.",
        "Português do Brasil."
      ],
      "geography": [
        "Online from Brazil’s Escola Virtual de Governo.",
        "Online, através da Escola Virtual de Governo do Brasil."
      ],
      "eligibility": [
        "Open to the public.",
        "Aberto ao público."
      ],
      "registration": [
        "Create or sign in to an EV.G account and enrol through the course page.",
        "Crie uma conta na EV.G ou inicie sessão e inscreva-se através da página do curso."
      ],
      "recognition": [
        "Enap digital certificate for learners who meet course requirements.",
        "Certificado digital da Enap para quem cumpra os requisitos do curso."
      ],
      "visible_caveat": [
        "The course page shows the December 2026 cohort. Check the current cohort before enrolling.",
        "A página do curso apresenta a turma de dezembro de 2026. Confirme a turma atual antes de se inscrever."
      ]
    },
    "brand": "Escola Nacional de Administração Pública (Enap) / Escola Virtual de Governo (EV.G)",
    "price": "free",
    "kind": "course",
    "minutes": 360,
    "parent": null,
    "credit": [
      "Microsoft is listed as content author.",
      "A Microsoft é indicada como autora dos conteúdos."
    ]
  },
  {
    "id": "UNI-058",
    "c": 1,
    "i": 14,
    "url": "https://academy.hubspot.com/pt/courses/hubspot-sales-software-certification-pt",
    "values": {
      "title": [
        "Sales Hub Software Training",
        "Formação no software Sales Hub"
      ],
      "card_summary": [
        "Learn how to organize sales contacts, tasks and deals in HubSpot.",
        "Aprenda a organizar contactos comerciais, tarefas e oportunidades de negócio na HubSpot."
      ],
      "detail_description": [
        "Explore prospecting workflows, deal management and reporting in HubSpot Sales Hub.",
        "Explore fluxos de trabalho de prospeção comercial, gestão de oportunidades de negócio e elaboração de relatórios no HubSpot Sales Hub."
      ],
      "learning_outcomes": [
        "Organize a sales pipeline and identify tools for tracking and reporting on deals.",
        "Organizar um pipeline de vendas e identificar ferramentas para acompanhar oportunidades de negócio e elaborar relatórios sobre elas."
      ],
      "audience": [
        "Sales staff and small businesses considering HubSpot Sales Hub.",
        "Profissionais de vendas e pequenos negócios que ponderam utilizar o HubSpot Sales Hub."
      ],
      "duration": [
        "1 hour 53 minutes",
        "1 hora e 53 minutos"
      ],
      "cost": [
        "Free learning materials. Some practice and certification steps may require access to Sales Hub Professional or Enterprise.",
        "Materiais de aprendizagem gratuitos. Algumas etapas de prática e certificação podem exigir acesso ao Sales Hub Professional ou Enterprise."
      ],
      "format": [
        "Online, on demand.",
        "Online, disponível a qualquer momento."
      ],
      "language": [
        "Portuguese edition.",
        "Edição em português."
      ],
      "geography": [
        "Online.",
        "Online."
      ],
      "eligibility": [
        "Course demonstrations are aimed at Sales Hub Professional and Enterprise users.",
        "As demonstrações do curso destinam-se a utilizadores do Sales Hub Professional e Enterprise."
      ],
      "registration": [
        "Use a free HubSpot Academy account to access the learning materials.",
        "Utilize uma conta gratuita na HubSpot Academy para aceder aos materiais de aprendizagem."
      ],
      "recognition": [
        "HubSpot Academy lists a Sales Hub software certification. Check the practical requirements for your account.",
        "A HubSpot Academy indica uma certificação do software Sales Hub. Confirme os requisitos práticos aplicáveis à sua conta."
      ],
      "visible_caveat": [
        "The time applies to the Portuguese learning bundle. A paid Sales Hub plan may be needed for practice or certification.",
        "O tempo indicado corresponde ao conjunto de conteúdos de aprendizagem em português. Poderá ser necessário um plano pago do Sales Hub para a prática ou a certificação."
      ]
    },
    "brand": "HubSpot Academy",
    "price": "free",
    "kind": "course",
    "minutes": 113,
    "parent": null
  }
];
const ui={
  "46": [
    "All",
    "Todos"
  ],
  "47": [
    "Learning resources",
    "Recursos de aprendizagem"
  ],
  "48": [
    "Training and programme catalogs",
    "Catálogos de formação e programas"
  ],
  "50": [
    "All",
    "Todos"
  ],
  "51": [
    "Learning",
    "Aprendizagem"
  ],
  "52": [
    "Catalogs",
    "Catálogos"
  ],
  "54": [
    "Learning resource",
    "Recurso de aprendizagem"
  ],
  "55": [
    "Training catalog",
    "Catálogo de formação"
  ],
  "58": [
    "Training, Tools & Opportunities",
    "Formação, ferramentas e oportunidades"
  ],
  "59": [
    "Saved items",
    "Recursos guardados"
  ],
  "60": [
    "Saved",
    "Guardados"
  ],
  "64": [
    "Remove from saved",
    "Retirar dos recursos guardados"
  ],
  "65": [
    "Save",
    "Guardar"
  ],
  "114": [
    "Visit ",
    "Visitar "
  ],
  "115": [
    "Opens in a new tab",
    "Abre num novo separador"
  ],
  "116": [
    "View details",
    "Ver detalhes"
  ],
  "119": [
    "What to check",
    "O que confirmar"
  ],
  "121": [
    "Back to results",
    "Voltar aos resultados"
  ],
  "123": [
    "What you can study",
    "O que pode estudar"
  ],
  "126": [
    "Saved",
    "Guardados"
  ],
  "127": [
    " resource",
    " recurso"
  ],
  "128": [
    " resources",
    " recursos"
  ],
  "129": [
    "Saved for this visit",
    "Guardados nesta visita"
  ],
  "130": [
    "Return to directory",
    "Voltar à lista"
  ],
  "131": [
    "Clear filters",
    "Limpar filtros"
  ],
  "132": [
    "Nothing saved yet",
    "Ainda não guardou recursos"
  ],
  "133": [
    "No matches",
    "Sem resultados"
  ],
  "134": [
    "Use the bookmark on a card to save it during this visit.",
    "Selecione o ícone de marcador num cartão para guardar o recurso durante esta visita."
  ],
  "135": [
    "Try another word or clear your filters.",
    "Experimente outra palavra ou limpe os filtros."
  ],
  "136": [
    "Browse all resources",
    "Ver todos os recursos"
  ],
  "142": [
    "Find practical ways to learn a skill, prepare for work or run a business.",
    "Encontre recursos práticos para desenvolver competências, preparar-se para o trabalho ou gerir um negócio."
  ],
  "143": [
    "Search resources",
    "Pesquisar recursos"
  ],
  "145": [
    "Search",
    "Pesquisar"
  ],
  "149": [
    "Categories",
    "Categorias"
  ],
  "150": [
    "Sort by",
    "Ordenar por"
  ],
  "151": [
    "Sort by title",
    "Ordenar por título"
  ],
  "full": [
    "Business support",
    "Apoio aos negócios"
  ],
  "compact": [
    "Business support",
    "Negócios"
  ],
  "resource_card": [
    "Business support resource",
    "Recurso de apoio aos negócios"
  ],
  "accessible": [
    "Business support",
    "Apoio aos negócios"
  ],
  "a0": [
    "Compare HP LIFE and OpenLearn",
    "Comparar HP LIFE e OpenLearn"
  ],
  "a1": [
    "Compare these two learning platforms",
    "Compare estas duas plataformas de aprendizagem"
  ],
  "a2": [
    "Cost",
    "Custo"
  ],
  "a3": [
    "Available languages",
    "Idiomas disponíveis"
  ],
  "a4": [
    "Geographic availability",
    "Disponibilidade geográfica"
  ],
  "a5": [
    "Eligibility",
    "Condições de elegibilidade"
  ],
  "a6": [
    "Format",
    "Formato"
  ],
  "a7": [
    "Registration",
    "Inscrição"
  ],
  "a8": [
    "Certificates and recognition",
    "Certificados e reconhecimento"
  ],
  "a9": [
    "Important information",
    "Informações importantes"
  ],
  "duration": [
    "Study time",
    "Tempo de estudo"
  ],
  "any_duration": [
    "Any duration",
    "Qualquer duração"
  ],
  "d1": [
    "Up to 30 minutes",
    "Até 30 minutos"
  ],
  "d2": [
    "Over 30 minutes to 1 hour",
    "Mais de 30 minutos até 1 hora"
  ],
  "d3": [
    "Over 1 hour to 3 hours",
    "Mais de 1 hora até 3 horas"
  ],
  "d4": [
    "Over 3 hours to 10 hours",
    "Mais de 3 horas até 10 horas"
  ],
  "d5": [
    "Over 10 hours",
    "Mais de 10 horas"
  ],
  "duration_hint": [
    "For ranges and time limits, the upper value determines the filter. Resources without a total study time appear only under Any duration.",
    "Nos intervalos de duração e nos limites de tempo, o valor máximo determina o filtro. Os recursos sem tempo total de estudo indicado aparecem apenas em «Qualquer duração»."
  ],
  "cost": [
    "Cost",
    "Custo"
  ],
  "any_cost": [
    "Any cost",
    "Qualquer custo"
  ],
  "free": [
    "Free learning",
    "Aprendizagem gratuita"
  ],
  "paid": [
    "Paid learning",
    "Aprendizagem paga"
  ],
  "variable": [
    "Conditional or variable cost",
    "Custo sujeito a condições ou variável"
  ],
  "cost_hint": [
    "Free learning can include optional paid exams or certificates.",
    "A aprendizagem gratuita pode incluir exames ou certificados facultativos pagos."
  ],
  "reset": [
    "Clear all filters",
    "Limpar todos os filtros"
  ],
  "parent": [
    "View platform",
    "Ver plataforma"
  ],
  "related": [
    "Related courses",
    "Cursos relacionados"
  ],
  "outcomes": [
    "What you’ll learn",
    "O que vai aprender"
  ],
  "audience": [
    "Who it’s for",
    "A quem se destina"
  ],
  "course": [
    "Course",
    "Curso"
  ],
  "module": [
    "Module",
    "Módulo"
  ],
  "schedule": [
    "Schedule",
    "Calendário"
  ],
  "no_results": [
    "No resources match these filters.",
    "Nenhum recurso corresponde a estes filtros."
  ],
  "visit": [
    "Visit {destination}",
    "Visitar {destination}"
  ],
  "destination": [
    "View details for {title}",
    "Ver detalhes de {title}"
  ],
  "time": [
    "Estimated study time",
    "Tempo de estudo estimado"
  ],
  "ui.language": [
    "Language of instruction",
    "Idioma de ensino"
  ],
  "ui.any": [
    "Any language",
    "Qualquer idioma"
  ],
  "ui.portuguese": [
    "Portuguese instruction",
    "Ensino em português"
  ],
  "lesson": [
    "Lesson",
    "Lição"
  ]
};
paths[13]="M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18";paths[14]="M3 20V4m0 16h18M6 15l5-5 3 3 7-8M15 5h6v6";
const $=s=>document.querySelector(s),esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const colors=[[],['#e1efe4','#23573d'],['#f9ebcf','#80500a'],['#e1edf1','#245668']]
let lang=+(document.documentElement.lang==='pt'),cat=0,q='',rev=false,only=false,prior,origin=null,position=0
const saved=new Set(),u=k=>esc(ui[k][lang]),v=(d,k)=>esc(d.values[k][lang]),title=d=>v(d,'title')
const full=[46,47,48,'full'],compact=[50,51,52,'compact'],labels=[0,54,55,'resource_card']
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const current=()=>items.find(d=>location.hash==='#'+d.id)
let instruction=0,duration=0,cost=''
const teachesPT=new Set([
  "UNI-044",
  "UNI-006",
  "UNI-046",
  "UNI-047",
  "UNI-049",
  "UNI-050",
  "UNI-051",
  "UNI-009",
  "UNI-054",
  "UNI-055",
  "UNI-056",
  "UNI-057",
  "UNI-058"
])
const taught=items.filter(d=>d.kind&&teachesPT.has(d.id))
const enabled=new Set(taught.map(d=>d.id)).size>=5&&new Set(taught.map(d=>d.parent||d.brand)).size>=3
function instructionMenu(){
 if(!enabled)return ''
 return `<div class="pick teach"><div class="line"><label for="instruction">${u('ui.language')}</label></div><select id="instruction" data-select="language"><option value="0">${u('ui.any')}</option><option value="1" ${instruction?'selected':''}>${u('ui.portuguese')}</option></select></div>`
}
paths.push('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2','M3 3h9l10 10-9 9L3 12zM8 8h.1')
function band(value){
 if(value==null)return 0
 const n=Array.isArray(value)?Math.max(...value):value
 return n<=30?1:n<=60?2:n<=180?3:n<=600?4:5
}
function meta(d){
 let bits=d.kind?['duration','cost','format'].map(k=>v(d,k)):d.meta.map(x=>esc(x[lang]))
 return '<div class="facts">'+bits.map((x,i)=>{
 const time=d.kind&&i===0,price=d.kind?i===1:(d.price&&i===(d.id==='CV-016'?2:0))
 return `<span class="${time?'clock':price?'price':''}">${time?icon(16):price?icon(17):''}${x}</span>`
 }).join('')+'</div>'
}
const ds=['any_duration','d1','d2','d3','d4','d5'],cs=['','free','paid','variable']
function filters(){
 return `<div class="filterrow">${categoryMenu()}${[['duration',ds,duration],['cost',cs,cost]].map(([id,keys,active])=>`<div class="pick"><div class="line"><label for="${id}">${u(id)}</label><button class="help" aria-label="${u(id)} · ${u('a9')}" aria-expanded="false" aria-controls="${id}Hint" data-action="hint"><svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor"/><path stroke="currentColor" stroke-width="2" d="M10 9v5m0-9v2"/></svg></button></div><select id="${id}" data-select="filter">${keys.map((k,i)=>`<option value="${id==='cost'?k:i}" ${active===(id==='cost'?k:i)?'selected':''}>${u(k||'any_cost')}</option>`).join('')}</select></div>`).join('')}
 ${instructionMenu()}<button class="compare" id="compare" data-action="compare">${icon(0)}${u('a0')}</button></div>
 <div class="explain"><p id="durationHint" hidden>${u('duration_hint')}</p><p id="costHint" hidden>${u('cost_hint')}</p></div><div id="applied"></div>`
}
function removeOne(key){
 const node={q:'input',cat:'#category',duration:'#duration',cost:'#cost',instruction:'#instruction'}[key]
 if(key==='q'){q='';$('input').value=''}
 if(key==='cat')category(0)
 if(key==='duration'){duration=0;$('#duration').value='0'}
 if(key==='instruction'){instruction=0;$('#instruction').value='0'}
 if(key==='cost'){cost='';$('#cost').value=''}
 list();$(node).focus({preventScroll:true})
}
function refreshControls(pool){
 const inCat=d=>!cat||cat===d.c,inTime=d=>!duration||band(d.minutes)===duration,inPrice=d=>!cost||cost===d.price
 const count=fn=>pool.filter(fn).length
 $('#currentCategory').textContent=ui[full[cat]][lang]
 $('#category').classList.toggle('on',cat!==0)
 document.querySelectorAll('#choices button').forEach((el,i)=>{
   const n=count(d=>(!i||d.c===i)&&inTime(d)&&inPrice(d))
   el.querySelector('em').textContent=n
   el.setAttribute('aria-pressed',String(cat===i))
   el.setAttribute('aria-label',ui[full[i]][lang]+' '+n+ui[n===1?127:128][lang])
 })
 for(const [id,keys] of [['duration',ds],['cost',cs]]){
  const time=id==='duration',sel=$('#'+id)
  sel.classList.toggle('on',Boolean(time?duration:cost))
  Array.from(sel.options).forEach((o,i)=>{
    const n=count(d=>inCat(d)&&(time?inPrice(d)&&(!i||band(d.minutes)===i):inTime(d)&&(!i||d.price===keys[i])))
    o.textContent=ui[keys[i]||'any_cost'][lang]+(i?' ('+n+')':'')
  })
 }
 const tags=[
  ['q',q.trim() && '“'+q.trim()+'”'],
  ['duration',duration && ui[ds[duration]][lang]],
  ['cost',cost && ui[cost][lang]],
  ['instruction',instruction && ui['ui.portuguese'][lang]]
 ]
 // Keep the search term as plain text in both the chip and its accessible name.
 $('#applied').replaceChildren(...tags.filter(([,name])=>name).map(([key,name])=>{
  const button=document.createElement('button')
  button.type='button'
  button.dataset.action='remove'
  button.dataset.key=key
  button.setAttribute('aria-label',name+' ×')
  const cross=document.createElement('span')
  cross.textContent='×'
  button.append(name+' ',cross)
  return button
 }))
}
function relations(d){
 const targets=d.parent?items.filter(x=>x.id===d.parent):items.filter(x=>x.parent===d.id)
 if(!targets.length)return ''
 return `<section class="relations"><h2>${u(d.parent?'parent':'related')}</h2>${targets.map(x=>`<a href="#${x.id}" data-action="related">${title(x)}${icon(6)}</a>`).join('')}</section>`
}
function info(d){
 const fields=d.kind?['learning_outcomes','audience','language','geography','eligibility','registration','recognition']:keys
 const labels=d.kind?['outcomes','audience','a3','a4','a5','a7','a8']:keys.map((_,i)=>'a'+(i+2))
 return '<dl>'+fields.map((k,i)=>!d.values[k]?"":`<div><dt>${u(labels[i])}</dt><dd>${v(d,k)}</dd></div>`).join('')+'</dl>'
}

function header(){
document.querySelector('.skip').textContent=ui[58][lang]
document.documentElement.lang=lang?'pt':'en'
document.title=(current()?current().values.title[lang]+' · ':location.hash==='#compare'?ui.a0[lang]+' · ':'')+ui[58][lang]+' — A PRASA'
$('header').innerHTML=`<div class="wrap"><a class="logo" href="../" aria-label="A PRASA — ${lang?'Início':'Home'}"><img style="display:block;width:100%"  alt="A PRASA" src="/assets/resource-hub/brand.svg"></a><button class="save" id="saved" aria-pressed="${only}" aria-label="${u(129)} ${saved.size}" data-action="saved">${icon(4)}<span class="wide">${u(129)} </span> ${saved.size}</button><div class="lang">${['English','Português'].map((l,i)=>`<button lang="${i?'pt':'en'}" aria-label="${i?'PT':'EN'} · ${l}" aria-pressed="${lang===i}" data-action="locale" data-index="${i}">${i?'PT':'EN'}</button>`).join('')}</div></div>`
$('footer').innerHTML='<a href="../">A PRASA</a> · '+u(58)
}
function syncRoute(){
 const target=(lang?'/pt':'')+'/trainings-tools/'
 if(location.protocol.startsWith('http')&&location.pathname!==target)history.replaceState(null,'',target+location.hash)
}
function language(i){lang=i;syncRoute();render();jumpVisible();$('.lang button[aria-pressed=true]').focus({preventScroll:true})}
let beforeSave=0;function showSaved(){
 origin=null
 if(!only)beforeSave=location.hash?position:scrollY
 if(!only){prior={q,cat,rev,cost,duration,instruction};q='';cat=0;duration=0;instruction=0;cost=''}else if(prior){({q,cat,rev,cost,duration,instruction}=prior)}
 only=!only
 if(location.hash)history.replaceState(null,'',location.href.split('#')[0])
 render();if(only)focusList();else{scrollTo(0,beforeSave);$('#saved').focus({preventScroll:true});jumpVisible()}
}
function focusList(){$('#results').focus({preventScroll:true});$('#results').scrollIntoView()}
function toggle(id){
 saved.has(id)?saved.delete(id):saved.add(id)
 header();if(current())detail(current());else list()
 const target=$('#b'+id)||$('#results');target.focus({preventScroll:true})
 if(target.id==='results')focusList()
}
function topRow(d){
 const on=saved.has(d.id),label=u(on?64:65)+' · '+title(d)
 return `<div class="top" style="--bg:${colors[d.c][0]};--fg:${colors[d.c][1]}"><span class="badge">${icon(d.i)}</span><span class="cat">${d.kind?(u(d.kind)+' · ')+esc(d.brand):u(labels[d.c])}</span><button id="b${d.id}" class="save" aria-pressed="${on}" aria-label="${label}" title="${label}" data-action="bookmark">${icon(4)}</button></div>`
}
function remember(id){position=scrollY;origin=id}
function card(d){return `<article>${topRow(d)}<h3>${title(d)}</h3><p>${v(d,'card_summary')}</p>${meta(d)}<a id="link${d.id}" href="#${d.id}" data-action="open" aria-label="${u(116)} · ${title(d)}">${u(116)}${icon(6)}</a></article>`}
function list(){
 const words=norm(q.trim()).split(/\s+/)
 const pool=items.filter(d=>(!only||saved.has(d.id))&&words.every(w=>norm([...Object.values(d.values).flat(),...(d.meta||[]).flat(),d.brand,...ui[full[d.c]]].join(' ')).includes(w)))
 const eligible=pool.filter(d=>!instruction||teachesPT.has(d.id))
 if(enabled){
 const sel=$('#instruction')
 sel.classList.toggle('on',!!instruction)
 const n=pool.filter(d=>teachesPT.has(d.id)&&(!duration||band(d.minutes)===duration)&&(!cost||cost===d.price)&&(!cat||cat===d.c)).length
 sel.options[1].textContent=ui['ui.portuguese'][lang]+' ('+n+')'
 }
 refreshControls(eligible)
 const result=eligible.filter(d=>(!duration||band(d.minutes)===duration)&&(!cost||cost===d.price)&&(!cat||cat===d.c)).sort((a,b)=>(rev?-1:1)*a.values.title[lang].localeCompare(b.values.title[lang],lang?'pt':'en',{sensitivity:'base'})||a.id.localeCompare(b.id))
 $('#count').textContent=only?u(126)+' · '+result.length:result.length+u(result.length===1?127:128)
 $('.clear').hidden=!(cat||q||duration||cost||instruction)
 $('#cards').innerHTML=result.length?'<div class="grid">'+result.map(card).join('')+'</div>':`<div class="empty"><h3>${u(only&&!saved.size?132:'no_results')}</h3><p>${u(only&&!saved.size?134:135)}</p><button class="solid" data-action="clearSaved">${u(136)}</button></div>`
}
function resetFilters(){instruction=0;duration=0;cost="";cat=0;q='';render();focusList()}
function categoryMenu(){
 return `<div id="picker"><label class="line" for="category" id="catLabel">${u(149)}</label>
 <button type="button" id="category" aria-labelledby="catLabel currentCategory" aria-expanded="false" aria-controls="choices" data-action="dropdown"><span id="currentCategory">${u(full[cat])}</span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
 <div id="choices" role="group" aria-labelledby="catLabel" hidden>${full.map((key,i)=>`<button type="button" aria-pressed="${cat===i}" data-action="category" data-index="${i}">${icon(i)}<span>${u(key)}</span> <em></em></button>`).join('')}</div></div>`
}
function setOpen(open,restore=false){
 const btn=$('#category'),menu=$('#choices')
 if(!menu)return
 menu.hidden=!open;btn.setAttribute('aria-expanded',String(open))
 if(open){
  menu.children[cat].focus({preventScroll:true})
  const rect=menu.getBoundingClientRect()
  if(rect.bottom>innerHeight-8||rect.top<0)$('#picker').scrollIntoView({block:'start'})
 }else if(restore)btn.focus({preventScroll:true})
}
function category(i){cat=i;list()}
document.addEventListener('keydown',e=>{
 const menu=$('#choices')
 if(!menu||!e.target.closest('#picker'))return
 if(e.key==='Escape'&&!menu.hidden){e.preventDefault();setOpen(false,true);return}
 if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return
 e.preventDefault()
 if(menu.hidden){setOpen(true);return}
 const idx=Array.from(menu.children).indexOf(e.target)
 const i=e.key==='Home'?0:e.key==='End'?3:(idx+(e.key==='ArrowUp'?3:1))%4
 menu.children[i].focus()
})
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
 if($('#choices')&&!$('#choices').hidden&&!e.target.closest('#picker'))setOpen(false)
})
function jumpTop(){focusList();$('#category').focus({preventScroll:true})}
function jumpVisible(){const btn=$('#jump');if(btn)btn.hidden=$('#cards').getBoundingClientRect().top>-60}
addEventListener('scroll',jumpVisible,{passive:true})
addEventListener('resize',jumpVisible)
function directory(){
 $('main').innerHTML=`<div class="hero"><div class="wrap"><div class="intro"><h1>${u(58)}</h1><p>${u(142)}</p><form role="search">${icon(5)}<input type="search" aria-label="${u(143)}" placeholder="${u(143)}"><button class="solid">${u(145)}</button></form></div></div><img alt="" class="art" src="/assets/resource-hub/garden.webp"></div>
 <div class="wrap results" tabindex="-1" id="results">${only?`<div class="row"><strong>${u(129)}</strong><button data-action="saved">${icon(7)}${u(130)}</button></div>`:''}
 ${filters()}
 <div class="row"><h2 id="count" aria-live="polite"></h2><button class="clear" data-action="clear">${u('reset')} ×</button><label><span class="wide">${u(150)}</span><select id="sort" aria-label="${u(151)}"><option>A – Z</option><option>Z – A</option></select></label></div><div id="cards"></div><button id="jump" aria-label="↑ ${u(149)}" hidden data-action="top">↑ <span>${u(149)}</span></button></div>`
 $('input').value=q;$('input').oninput=e=>{q=e.target.value;list()}
 $('#sort').selectedIndex=+rev;$('#sort').onchange=e=>{rev=!!e.target.selectedIndex;list()}
 $('form').onsubmit=e=>{e.preventDefault();focusList()};list()
}
function back(){return `<button id="back" data-action="back">${icon(7)}${u(121)}</button>`}
const short=d=>d.values.title[lang].split(' — ')[0]
function out(d){return `<a class="solid outside" target="_blank" rel="noopener noreferrer" href="${esc(d.url)}" aria-describedby="hint${d.id}">${u(114)}${esc(short(d))}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19 19 5M6 5H19V18"/></svg></a><small id="hint${d.id}">${u(115)} · ${new URL(d.url).hostname}</small>`}
const keys=['cost','language_availability','geographic_availability','eligibility','delivery_format','registration','recognition']
function detail(d){
 const extra=d.values.detail_description
 $('main').innerHTML=`<div class="detail">${back()}<article class="panel">${topRow(d)}<h1>${title(d)}</h1><p>${v(d,extra?'detail_description':'card_summary')}</p>${d.credit?'<small class="credit">'+esc(d.credit[lang])+'</small>':''}${meta(d)}
 <section class="notice"><h2>${u('a9')}</h2><p>${v(d,'visible_caveat')}</p></section>
 ${extra?info(d):''}${out(d)}${relations(d)}</article></div>`
}
function compare(){
 const pair=['UNI-001','UNI-030'].map(id=>items.find(d=>d.id===id))
 $('main').innerHTML=`<div class="wrap comparison">${back()}<h1>${u('a0')}</h1><div class="pair">${pair.map(d=>`<div class="brand">${icon(d.i)}${esc(short(d))}</div>`).join('')}</div>
 ${['card_summary','visible_caveat'].map((k,i)=>`<section><h2>${u(i?'a9':123)}</h2><div class="pair">${pair.map(d=>`<p><span class="sr">${esc(short(d))} </span>${v(d,k)}</p>`).join('')}</div></section>`).join('')}
 <div class="pair">${pair.map(d=>'<div>'+out(d)+'</div>').join('')}</div></div>`
}
function render(){header();if(current())detail(current());else if(location.hash==='#compare')compare();else directory()}
onpopstate=()=>{if(location.pathname.startsWith('/pt/')!==Boolean(lang))onhashchange()}
history.scrollRestoration='manual'
onhashchange=()=>{syncRoute();render();scrollTo(0,$('#back')?0:position);const el=$('#back')||(origin&&document.getElementById(origin))||$('#results');el.focus({preventScroll:true});if(el.id.startsWith('link')&&(el.getBoundingClientRect().bottom>innerHeight||el.getBoundingClientRect().top<0))el.scrollIntoView({block:'center'});if(!$('#back'))origin=null}
render()
$('.skip').addEventListener('click', e=>{
 e.preventDefault()
 $('main').focus()
 $('main').scrollIntoView()
})
document.addEventListener('change', event=>{
 const control=event.target.closest('[data-select]')
 if (!control) return
 const actions={
  language(){instruction=+this.value;list()},
  filter(){if(this.id==='duration')duration=+this.value;else cost=this.value;list()}
 }
 actions[control.dataset.select].call(control)
})

document.addEventListener('click', event=>{
 const control=event.target.closest('[data-action]')
 if (!control) return
 const actions={
  hint(){let box=document.getElementById(this.getAttribute('aria-controls'));box.hidden=!box.hidden;this.setAttribute('aria-expanded',!box.hidden)},
  compare(){remember(this.id);location.hash='compare'},
  remove(){removeOne(this.dataset.key)},
  related(){event.preventDefault();history.replaceState(null,'',this.hash);render();scrollTo(0,0);$('#back').focus()},
  saved(){showSaved()},
  locale(){language(+this.dataset.index)},
  bookmark(){toggle(this.id.slice(1))},
  open(){remember(this.id)},
  clearSaved(){only=false;prior=null;resetFilters()},
  dropdown(){setOpen($('#choices').hidden)},
  category(){category(+this.dataset.index);setOpen(false,true)},
  clear(){resetFilters()},
  top(){jumpTop()},
  back(){if(origin)history.back();else {history.replaceState(null,'',location.pathname);render();focusList()}}
 }
 actions[control.dataset.action].call(control)
})
