export const SAMPLE_NOTES = [
  {
    label: 'Photosynthesis',
    subject: 'Biology',
    topic: 'Photosynthesis — Light and Dark Reactions',
    text: `Photosynthesis is the process by which green plants, algae, and some bacteria convert light energy into chemical energy stored in glucose. It takes place mainly inside chloroplasts, which contain the green pigment chlorophyll that absorbs sunlight most strongly in the blue and red regions of the spectrum.

The overall balanced equation for photosynthesis is: 6CO2 + 6H2O + light energy -> C6H12O6 + 6O2. Carbon dioxide enters the leaf through tiny pores called stomata, while water is absorbed by the roots and transported through xylem vessels to the leaves. Oxygen, a by-product of splitting water molecules, is released back into the atmosphere through the stomata.

Photosynthesis occurs in two main stages. The light-dependent reactions take place in the thylakoid membranes. During this stage, chlorophyll absorbs photons and water molecules undergo photolysis, releasing oxygen, protons, and electrons. The excited electrons travel through an electron transport chain, generating ATP through photophosphorylation and reducing NADP+ to NADPH. These energy carriers provide the chemical power needed for the next stage.

The light-independent reactions, commonly known as the Calvin cycle, take place in the stroma of the chloroplast. Although they do not directly require light, they depend on the ATP and NADPH produced during the light reactions. In a process called carbon fixation, the enzyme RuBisCO catalyzes the attachment of carbon dioxide to a five-carbon sugar called RuBP, producing an unstable six-carbon compound that immediately splits into two molecules of 3-PGA. Using ATP and NADPH, 3-PGA is reduced to G3P (glyceraldehyde-3-phosphate). Some G3P molecules combine to form glucose, while the rest are recycled through a series of reactions to regenerate RuBP so the cycle can continue.

Several environmental factors influence the rate of photosynthesis, summarized by Blackman's law of limiting factors. Light intensity increases the rate up to a saturation point, after which other factors limit the process. Carbon dioxide concentration also raises the rate until enzyme activity becomes saturated. Temperature affects the Calvin cycle enzymes: rates generally double with every 10 degree Celsius rise until about 35 degrees Celsius, above which enzymes denature and photosynthesis slows sharply. Water scarcity causes stomata to close, reducing carbon dioxide intake and slowing photosynthesis.`,
  },
  {
    label: 'DBMS Transactions',
    subject: 'Computer Science (DBMS)',
    topic: 'ACID Properties & Database Transactions',
    text: `A database transaction is a sequence of operations performed as a single logical unit of work. Transactions are essential in database management systems because they preserve data integrity even when multiple users access data concurrently or when system failures occur. For example, a bank transfer involves debiting one account and crediting another; both operations must succeed together or neither should be applied.

ACID is an acronym for the four fundamental properties that guarantee reliable processing of database transactions. Atomicity ensures that a transaction is treated as an indivisible unit: either all its operations are committed to the database, or all of them are rolled back, leaving no partial changes. If a power failure occurs halfway through a transfer, atomicity ensures the partial debit is undone.

Consistency ensures that a transaction brings the database from one valid state to another valid state while preserving all integrity constraints, such as primary keys, foreign keys, and application-specific rules like an account balance never dropping below zero. Isolation ensures that concurrently executing transactions do not interfere with one another's intermediate results, as if each transaction were executed sequentially. Durability guarantees that once a transaction has been committed, its changes persist permanently even if the system crashes immediately afterward, typically enforced through write-ahead logging (WAL) and non-volatile storage.

Concurrency problems can arise when isolation is poorly managed. A dirty read occurs when one transaction reads uncommitted data written by another transaction that later rolls back. A non-repeatable read happens when a transaction reads the same row twice and gets different values because another transaction modified and committed that row in between. A phantom read occurs when a transaction re-executes a range query and finds new rows inserted or deleted by another committed transaction.

Database systems solve concurrency problems using locking protocols and isolation levels. Two-Phase Locking (2PL) requires a transaction to acquire all its locks in a growing phase before releasing any locks in a shrinking phase, ensuring conflict serializability. The SQL standard defines four isolation levels: Read Uncommitted (lowest protection, allows dirty reads), Read Committed (prevents dirty reads), Repeatable Read (prevents dirty and non-repeatable reads), and Serializable (highest isolation, prevents all three phenomena by making concurrent execution equivalent to serial execution).`,
  },
  {
    label: 'French Revolution',
    subject: 'History',
    topic: 'Causes and Impact of the French Revolution (1789)',
    text: `The French Revolution of 1789 was a period of radical political and social upheaval in France that dismantled the absolute monarchy, ended feudal privileges of the aristocracy, and profoundly shaped modern democratic ideals across the world. French society under the Ancien Regime was divided into three estates: the First Estate comprised the clergy, the Second Estate comprised the nobility, and both privileged estates were largely exempt from taxes. The Third Estate, representing about 97 percent of the population including peasants, urban workers, and the bourgeoisie, bore the heavy burden of taxation without proportionate political representation.

Long-term economic distress pushed the kingdom toward crisis. France had accumulated enormous national debt through extravagant royal spending at Versailles and costly foreign wars, notably France's financial support for the American War of Independence. The harvest failures of 1788 triggered severe food shortages and soaring bread prices, while widespread unemployment hit urban centers. Enlightenment thinkers such as Jean-Jacques Rousseau, Voltaire, and Montesquieu challenged the divine right of kings and popularized ideas of popular sovereignty, natural rights, separation of powers, and equality before the law.

In May 1789, King Louis XVI summoned the Estates-General to address the financial crisis, but disputes over voting procedures led representatives of the Third Estate to declare themselves the National Assembly on June 17, 1789, and swear the Tennis Court Oath not to disband until France had a constitution. On July 14, 1789, Parisian revolutionaries stormed the Bastille fortress-prison seeking arms and gunpowder, an event celebrated today as France's national day. In August 1789, the National Assembly adopted the Declaration of the Rights of Man and of the Citizen, proclaiming liberty, equality, property rights, and popular sovereignty.

In 1791 a constitutional monarchy was briefly established, but war with Austria and Prussia, economic hardship, and radicalization led to the monarchy's abolition and the establishment of the First French Republic in September 1792. King Louis XVI was executed by guillotine in January 1793. The Reign of Terror from 1793 to 1794, led by Maximilien Robespierre and the Jacobins, saw thousands executed before Robespierre himself was overthrown. Political instability eventually enabled Napoleon Bonaparte's coup in 1799. The revolution's legacy includes the abolition of feudalism, codification of civil rights, spread of nationalism, and the enduring principles of "Liberte, Egalite, Fraternite."`,
  },
];

export const SUGGESTION_CARDS = [
  {
    title: 'Explain simply',
    subtitle: 'Why does time slow down near massive objects? Use everyday analogies.',
    prompt: 'Explain why time slows down near massive objects (gravitational time dilation) using simple everyday analogies a college student can visualize.',
    tag: 'Physics',
    color: 'blue',
  },
  {
    title: 'Crack a concept',
    subtitle: 'Operating Systems: deadlock vs starvation vs livelock',
    prompt: 'Explain the difference between deadlock, starvation, and livelock in Operating Systems simply, with a real-life analogy and a small comparison table.',
    tag: 'Computer Science',
    color: 'lavender',
  },
  {
    title: 'Exam-ready notes',
    subtitle: '5-mark university answer on ACID properties',
    prompt: 'Write a university exam-ready 5-mark answer on ACID properties in DBMS with definitions, examples, and a summary table.',
    tag: 'Exam Prep',
    color: 'violet',
  },
  {
    title: 'Step-by-step math',
    subtitle: 'Solve a calculus integral step by step',
    prompt: 'Solve step by step for a college student: integral of (x * e^x) dx, explaining integration by parts in simple terms and common sign mistakes.',
    tag: 'Mathematics',
    color: 'sky',
  },
];

export const STARTER_PROMPTS = [
  { title: 'Explain Simply', text: 'Explain the difference between mitosis and meiosis using a simple analogy.', icon: '💡' },
  { title: 'Step-by-Step Math', text: 'Solve step-by-step with clear reasoning: integrate x * e^x dx using integration by parts.', icon: '🧮' },
  { title: '5-Mark Exam Answer', text: 'Write an exam-ready 5-mark answer on deadlock in Operating Systems, including necessary conditions.', icon: '📝' },
  { title: 'Socratic Tutor', text: 'Help me understand why the sky appears blue without just giving me the answer directly.', icon: '🧭' },
];
