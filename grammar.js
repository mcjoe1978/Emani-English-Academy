// Each line provides four contexts, the key, two distractors and a teaching point.
const lessons = [
['Adjectives with prepositions','Learn each adjective with its partner. Before a verb, add -ing after the preposition.',[
['I am good ___ {drawing|skating|singing|maths}.','at','on','to','Use good at for a skill.'],
['She is interested ___ {space|birds|music|dancing}.','in','on','at','Use interested in for something you want to explore.'],
['We are proud ___ {our team|our work|our school|our garden}.','of','at','on','Proud goes with of.'],
['He is afraid ___ {spiders|the dark|storms|heights}.','of','in','at','Say afraid of the thing that scares you.'],
['Be kind ___ {your sister|animals|new students|your friends}.','to','at','of','Use kind to before the person or animal.']]],
['Feelings and causes · -ed or -ing','Use -ed for how someone feels and -ing for what causes that feeling.',[
['I felt ___ when {the lights went out|I heard a roar|the floor shook|I saw a shark}.','frightened','frightening','frighten','The speaker feels fear. Use frightened.'],
['The {puzzle|story|lesson|film} made us curious. It was ___.','interesting','interested','interest','The thing makes people curious. Use interesting.'],
['We felt ___ after {the race|our long walk|football practice|the climb}.','tired','tiring','tire','We describe our feeling with tired.'],
['The {game|ride|show|match} made my heart beat faster. It was ___.','exciting','excited','excite','The event causes excitement. Use exciting.'],
['I felt ___ because I could not understand {the map|the rule|the question|the instructions}.','confused','confusing','confuse','The speaker feels confused.']]],
['Choosing a, an or the','Use a or an for one new thing. Use the when we know which one.',[
['I saw ___ {owl|elephant|eagle|ant} for the first time.','an','a','no article','The next sound is a vowel.'],
['Can I borrow ___ {pen|ruler|pencil|book}? Any one will do.','a','an','no article','One countable thing with a consonant sound needs a here.'],
['I found a {key|coin|shell|ring}. I put ___ {key|coin|shell|ring} in my bag.','the','an','no article','We already know which object it is.'],
['It took us ___ hour to {get home|cook lunch|finish|reach the lake}.','an','a','no article','The h in hour is silent.'],
['We need ___ {uniform|unicycle|useful tool|USB cable}. Any one will do.','a','an','no article','The first sound is like y in yes.']]],
['When to leave out the','Choose “no article” for an empty gap. Use the for a specific group, but usually leave it out for general ideas.',[
['In general, ___ {cats|dogs|horses|rabbits} need water.','no article','the','a','Plural animals in general take no article.'],
['Please close ___ only {window|door|gate|box} in this building.','the','no article','a','Only identifies one specific thing.'],
['My friend speaks ___ {English|Spanish|Romanian|French}.','no article','the','an','Language names usually stand alone.'],
['We crossed ___ {Thames|Danube|Nile|Amazon} by boat.','the','no article','a','Use the with river names.'],
['My aunt lives in ___ {London|Paris|Bucharest|Rome}.','no article','the','a','These city names take no article.']]],
['Comparing things','Use a comparative before than. Short adjectives often take -er. Longer ones often need more.',[
['This {tree|tower|building|giraffe} is ___ than that one. (tall)','taller','tallest','more taller','Add -er to tall.'],
['My {bag|box|book|room} is ___ than yours. (big)','bigger','biger','biggest','Double the final g before -er.'],
['This {song|dance|game|task} is ___ than the last one. (easy)','easier','easyer','easiest','Change y to i before -er.'],
['This {film|story|book|lesson} is ___ than the other one. (interesting)','more interesting','interestinger','most interesting','Use more with interesting.'],
['My {score|drawing|plan|idea} is ___ than before. (good)','better','gooder','best','Good changes to better when comparing two things.']]],
['Giving a reason with to','To explain why you do something, use to and the base verb.',[
['I went to the library ___ a {book|comic|story|magazine}.','to read','to reading','for read','Why did I go? To read.'],
['We ran ___ the {bus|train|tram|ferry}.','to catch','catch','to caught','Use to catch to show our goal.'],
['I used a pencil ___ a {cat|house|star|flower}.','to draw','to drew','for draw','Use to draw after the tool you used.'],
['She went outside ___ {football|tennis|a game|basketball}.','to play','for play','to playing','Use to plus play to explain why.'],
['I opened my bag ___ my {keys|lunch|phone|notebook}.','to find','to found','for find','Find is the base form after to.']]],
['Things we can count','Use many with things you can count and much with amounts. Use a container to count a drink.',[
['How ___ {apples|chairs|coins|eggs} do we need?','many','much','a','These are plural things we can count.'],
['How ___ {milk|water|rice|flour} is left?','much','many','a','Ask how much for an amount.'],
['There are three ___ of {milk|juice|water|lemonade}.','bottles','bottle','a bottle','Count the bottles. Three needs a plural.'],
['There is ___ {rice|sugar|bread|cheese} on the table.','some','many','an','Use some for an unspecified amount.'],
['We need ___ {egg|apple|onion|orange} for this recipe.','an','many','much','One countable item starting with a vowel sound takes an.']]],
['Past actions · in progress or complete','Use was or were + -ing for an action in progress. Use the past simple for a finished event.',[
['I ___ when the {bell|phone|alarm|doorbell} rang. (in progress)','was reading','were reading','am reading','With I, use was and the -ing form.'],
['They ___ when it started to {rain|snow|hail|drizzle}. (in progress)','were walking','was walking','are walking','They takes were in the past.'],
['While I was {singing|dancing|painting|cooking} yesterday, the lights suddenly ___ out.','went','go','going','The sudden event is complete. Go becomes went.'],
['At six yesterday, we ___ still {playing|studying|eating|waiting}.','were','was','are','Use were with we in the past.'],
['Yesterday she ___ her {bag|hat|coat|scarf} and ran outside.','grabbed','grabs','grabbing','Two finished events follow each other. Use grabbed.']]],
['Showing ownership with apostrophes','Add ’s to one owner or an irregular plural. Add just an apostrophe to a plural ending in s.',[
['This {book|toy|bag|bike} belongs to Mia. It is ___ {book|toy|bag|bike}.','Mia’s','Mias’','Mias','One owner takes ’s.'],
['Two girls share this {tent|room|desk|garden}. It is the ___ {tent|room|desk|garden}.','girls’','girl’s','girls’s','Girls already ends in s. Add only an apostrophe.'],
['The {toys|coats|hats|books} belong to the children. They are the ___ {toys|coats|hats|books}.','children’s','childrens’','childrens','Children is plural but has no final s. Add ’s.'],
['One dog has a blue {ball|bowl|collar|blanket}. It is the ___ {ball|bowl|collar|blanket}.','dog’s','dogs’','dogs’s','There is only one dog. Add ’s.'],
['These {bikes|shoes|tickets|pens} belong to both boys. They are the ___ {bikes|shoes|tickets|pens}.','boys’','boy’s','boys’s','Both boys means plural. Put the apostrophe after s.']]],
['Places · in, on or at','Use in for an area or container, on for a surface and at for a meeting point.',[
['My cousins live ___ {Spain|France|Italy|Romania}.','in','on','at','Use in with countries.'],
['The picture hangs ___ the {wall|kitchen wall|back wall|bedroom wall}.','on','in','at','A picture hangs on a surface.'],
['Meet me ___ the {bus stop|entrance|traffic lights|school gate} at noon.','at','in','on','Think of this meeting place as a point.'],
['The {fish|shark|dolphin|whale} is swimming deep ___ the sea.','in','at','on','The animal is surrounded by water.'],
['Our {flat|classroom|office|room} is ___ the third floor.','on','at','in','Use on with floor numbers.']]],
['Time · at, in or on','Use at for clock times, on for days and dates, and in for months and years.',[
['The lesson starts ___ {six|nine|ten|two} o’clock.','at','on','in','A clock time takes at.'],
['We have art ___ {Monday|Friday|Tuesday|Wednesday}.','on','in','at','Use on with days of the week.'],
['My birthday is ___ {May|March|April|July}.','in','on','at','A month without a day takes in.'],
['The club opened ___ {2020|2018|2022|2015}.','in','at','on','Use in with a year.'],
['The concert is ___ {5 May|8 June|12 March|6 April}.','on','at','in','Use on with a full date.']]],
['Everyday routines · present simple','Use the base verb with I, you, we and they. Add -s or -es with he, she or it.',[
['She ___ {tennis|chess|football|the piano} every day.','plays','play','playing','She needs plays.'],
['My friends ___ to {school|the park|the library|class} every morning.','walk','walks','walking','My friends means they. Use walk.'],
['He ___ his {hands|face|bike|car} every day.','washes','washs','wash','Add -es after sh with he.'],
['She does not ___ {milk|tea|juice|water} at breakfast.','drink','drinks','drinking','After does not, use the base verb.'],
['I ___ {English|maths|music|science} after lunch.','study','studies','studying','Use the base form with I.']]],
['Possessions · have got','Use have got with I, you, we and they. Use has got with he, she and it.',[
['I ___ got a new {bike|ball|watch|hat}.','have','has','am','Use have got with I.'],
['My brother ___ got two {cats|dogs|fish|rabbits}.','has','have','is','My brother means he. Use has got.'],
['___ you got a {pencil|ruler|pen|ticket}?','Have','Has','Do','Move have before you to ask a question.'],
['She ___ got any {money|stickers|coins|pets}. (negative)','hasn’t','haven’t','doesn’t','Has not got becomes hasn’t got.'],
['Have they got {skates|helmets|gloves|boots}? Yes, they ___.','have','has','do','Repeat have in the short answer.']]],
['Present forms of be','I am, you are, he or she is. Use are for we and they. Move the verb first to ask a question.',[
['I ___ {ready|happy|hungry|tired} now.','am','is','are','Use am after “I”.'],
['The {dog|baby|cat|bird} ___ asleep.','is','am','are','One animal or person takes is.'],
['Those {books|shoes|gloves|bags} ___ mine.','are','is','am','Those points to more than one thing.'],
['___ you {cold|thirsty|warm|busy}?','Are','Is','Am','Put are before you.'],
['We ___ not {late|alone|lost|afraid}.','are','is','am','Use are not with we.']]],
['Small amounts · few, a few, little and a bit of','Use few with plural things and little with amounts. A few and a bit of mean some. Few and little suggest almost none.',[
['There are very ___ {chairs|books|cups|plates} left.','few','little','a few','Very few goes with plural nouns.'],
['There is very ___ {water|milk|time|space} left.','little','few','a little','Very little goes with an amount.'],
['I have ___ {coins|pens|stickers|cards} to share. (some)','a few','a little','a bit of','Use a few before a plural noun.'],
['Please add ___ {sugar|milk|salt|flour}. (a small amount)','a bit of','a few','few','A bit of comes before an uncountable noun.'],
['We have ___ {time|paint|paper|rice} left. (some, enough for now)','a little','little','a few','A little means some. Little suggests almost none.']]],
['Building questions','Put be or a helping verb before the subject. Use do or does for everyday actions and did for past actions.',[
['Where ___ she {train|work|study|swim} every day?','does','do','is','She takes does before the base verb.'],
['What ___ you {buy|eat|see|make} yesterday?','did','does','are','Yesterday points to the past. Use did.'],
['How old ___ your {brother|sister|cousin|friend}?','is','does','are','Ask about one person’s age with is.'],
['When ___ they usually {dance|sing|practise|train}?','do','does','are','Use do with they for routines.'],
['Can she ___ a {bike|horse|pony|scooter}?','ride','rides','to ride','After can, use the base form.']]],
['Describing what is there','Use there is with one thing or an amount. Use there are with plural things. For questions, put is or are first.',[
['There ___ a {kite|bird|plane|cloud} in the sky.','is','are','am','One thing takes there is.'],
['There ___ three {girls|boys|teachers|children} outside.','are','is','am','Three means more than one. Use there are.'],
['___ there any {milk|juice|rice|water} left?','Is','Are','Do','Ask Is there with an uncountable noun.'],
['___ there any {trees|shops|parks|schools} nearby?','Are','Is','Does','Use Are there with a plural noun.'],
['There ___ any {eggs|plates|forks|cups} here. (negative)','aren’t','isn’t','don’t','Use there aren’t with plural nouns.']]],
['Verb pairs · -ing or to + verb','Learn the form that follows each verb. Enjoy and finish take -ing. Want, hope and decide take to plus a verb.',[
['I enjoy ___ {stories|poems|comics|books}.','reading','to read','read','After enjoy, use reading.'],
['We decided ___ the {museum|zoo|castle|farm}.','to visit','visiting','visit','After decide, use to visit.'],
['She wants ___ a {song|poem|story|letter}.','to write','writing','write','After want, use to write.'],
['He finished ___ his {lunch|breakfast|sandwich|apple}.','eating','to eat','eat','After finish, use eating.'],
['They hope ___ the {race|game|match|prize}.','to win','winning','win','After hope, use to win.']]]
];

const examples=[
  'Leo is good at swimming.',
  'The trip was exciting. I was excited.',
  'I saw a fox. The fox ran away.',
  'Birds have wings. The birds in our garden are small.',
  'A horse is faster than a snail.',
  'I went upstairs to get my coat.',
  'How many glasses? How much juice?',
  'We were eating when Dad arrived.',
  'This is my sister’s guitar.',
  'The book is on the table.',
  'We meet at four on Sundays.',
  'I dance. My friend dances too.',
  'We have got a piano. Ella has got a drum.',
  'I am ten and my friends are eleven.',
  'We need a few lemons and a little water.',
  'Where do your friends play?',
  'There is a pond. There are two ducks.',
  'I enjoy dancing and I want to learn more.'
];

export const grammar=lessons.map(([title,rule,patterns],id)=>({
  title,rule,id,example:examples[id],
  groups:patterns.map(([sentence,key,b,c,why])=>Array.from({length:4},(_,i)=>({
    prompt:sentence.replace(/\{([^}]+)\}/g,(_,words)=>words.split('|')[i]),
    choices:[key,b,c],why,title
  })))
}));
