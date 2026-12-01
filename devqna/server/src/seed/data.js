// Sample content. `age` is in days before the moment you run the seed;
// `after` is how many hours after the question an answer arrived.

export const DEMO_PASSWORD = 'Password123!';

export const users = [
  ['asha', 'Asha Rao', 'admin@devqna.test', 'admin', 'Looks after DevQnA. Teaches web basics on weekends.'],
  ['marcus', 'Marcus Lee', 'mod@devqna.test', 'moderator', 'Moderator. Backend developer who still googles flexbox.'],
  ['priya', 'Priya Nair', 'user@devqna.test', 'user', 'Second-year student learning the MERN stack.'],
  ['diego', 'Diego Fernandez', 'diego@devqna.test', 'user', 'Switching careers from design to front end.'],
  ['mei', 'Mei Tanaka', 'mei@devqna.test', 'user', 'Python, data and lots of tea.'],
  ['tom', 'Tom Okafor', 'tom@devqna.test', 'user', 'Bootcamp grad building small tools.'],
  ['sara', 'Sara Haddad', 'sara@devqna.test', 'user', 'I like explaining things with tiny examples.'],
  ['liam', 'Liam Novak', 'liam@devqna.test', 'user', 'Learning Java at university.'],
  ['ananya', 'Ananya Iyer', 'ananya@devqna.test', 'user', 'Node.js and databases.'],
  ['jonas', 'Jonas Weber', 'jonas@devqna.test', 'user', 'Git enthusiast, accidental force-pusher.'],
  ['fatima', 'Fatima Bello', 'fatima@devqna.test', 'user', 'CSS is my favourite puzzle.'],
  ['kenji', 'Kenji Mori', 'kenji@devqna.test', 'user', 'Asking questions so you do not have to.'],
].map(([username, name, email, role, bio]) => ({ username, name, email, role, bio }));

const code = (language, ...lines) => ['```' + language, ...lines, '```'].join('\n');
const text = (...blocks) => blocks.join('\n\n');
const a = (by, after, votes, body, accepted = false) => ({ by, after, votes, body, accepted });

export const questions = [
  {
    by: 'priya', age: 12, views: 482, tags: ['javascript', 'async'],
    title: 'Why does my fetch call return a Promise instead of the data?',
    body: text(
      'I expected `data` to be the list of users, but the console shows `Promise { <pending> }`.',
      code('js', 'function getUsers() {', "  return fetch('/api/users').then((res) => res.json());", '}', '', 'const data = getUsers();', 'console.log(data);'),
      'What am I missing?',
    ),
    answers: [
      a('sara', 2, 9, text(
        'A function that does network work cannot hand you the result immediately, so it hands you a **Promise** for it. Wait for the Promise before using the value:',
        code('js', 'async function main() {', '  const data = await getUsers();', '  console.log(data);', '}', '', 'main();'),
        'In an ES module you can also use `await` at the top level, without the wrapper function.',
      ), true),
      a('ananya', 5, 3, text(
        'You can also keep using `.then`. Anything that needs the data goes inside the callback:',
        code('js', 'getUsers().then((data) => console.log(data));'),
        'It is also worth checking `res.ok`, because `fetch` does not reject on a 404 or 500.',
      )),
    ],
  },
  {
    by: 'diego', age: 9, views: 371, tags: ['react', 'javascript'],
    title: 'React state does not update immediately after calling setState',
    body: text(
      'I click the button and the log is always one step behind.',
      code('jsx', 'const [count, setCount] = useState(0);', '', 'function handleClick() {', '  setCount(count + 1);', '  console.log(count); // still the old value', '}'),
      'Is `setCount` broken or am I using it wrong?',
    ),
    answers: [
      a('priya', 3, 4, text(
        '`count` is a constant for the current render. `setCount` asks React to render again, and the *next* render gets the new value.',
        'If you need the new number right away, calculate it first:',
        code('js', 'const next = count + 1;', 'setCount(next);', 'console.log(next);'),
      )),
      a('sara', 4, 8, text(
        'It is not broken. State behaves like a snapshot for each render. When the new value depends on the old one, pass a function:',
        code('js', 'setCount((current) => current + 1);'),
        'This matters if you update the same state twice in one handler. To react to a change after rendering, use `useEffect` with `count` as a dependency.',
      ), true),
    ],
  },
  {
    by: 'tom', age: 8, views: 254, tags: ['css', 'flexbox', 'html'],
    title: 'How do I center a div both horizontally and vertically?',
    body: text('I have a card inside a full-height section and it sticks to the top left.', code('html', '<section class="hero">', '  <div class="card">Hello</div>', '</section>')),
    answers: [
      a('fatima', 1, 10, text(
        'Make the parent a grid and ask it to place its children in the middle:',
        code('css', '.hero {', '  display: grid;', '  place-items: center;', '  min-height: 100vh;', '}'),
        'The `min-height` is important. Without a height there is no spare vertical space to center in.',
      ), true),
      a('diego', 6, 4, text('Flexbox works too:', code('css', '.hero {', '  display: flex;', '  justify-content: center;', '  align-items: center;', '  min-height: 100vh;', '}'))),
    ],
  },
  {
    by: 'mei', age: 14, views: 198, tags: ['python'],
    title: 'Why does my Python default list argument keep growing?',
    body: text(
      'Each call should start with an empty list, but the old items stay.',
      code('python', 'def add_item(item, basket=[]):', '    basket.append(item)', '    return basket', '', "print(add_item('apple'))  # ['apple']", "print(add_item('pear'))   # ['apple', 'pear']"),
    ),
    answers: [
      a('asha', 7, 7, text(
        'Default values are created **once**, when the function is defined, so every call shares the same list. Use `None` as the default:',
        code('python', 'def add_item(item, basket=None):', '    if basket is None:', '        basket = []', '    basket.append(item)', '    return basket'),
      ), true),
    ],
  },
  {
    by: 'liam', age: 11, views: 142, tags: ['java'],
    title: 'What is the difference between == and equals() for Java strings?',
    body: text('This prints `false` even though both strings look the same.', code('java', 'String a = new String("hi");', 'String b = new String("hi");', 'System.out.println(a == b);')),
    answers: [
      a('ananya', 9, 6, text(
        '`==` checks whether two variables point to the **same object**. `equals()` checks whether the characters match.',
        code('java', 'System.out.println(a.equals(b)); // true'),
        'If either value can be `null`, use `java.util.Objects.equals(a, b)`.',
      ), true),
    ],
  },
  {
    by: 'kenji', age: 7, views: 316, tags: ['git'],
    title: 'How do I undo my last Git commit but keep the changes?',
    body: text('I committed too early. I want the files to stay edited so I can commit them properly. I have not pushed yet.'),
    answers: [
      a('jonas', 1, 8, text(
        'Move the branch back one commit and leave your work in place:',
        code('bash', 'git reset --soft HEAD~1'),
        '`--soft` keeps the changes staged. Leave out the flag if you want them unstaged. Avoid `--hard`, which throws the changes away.',
      ), true),
      a('marcus', 3, 3, text('If you only need to fix the message or add a forgotten file, amend the commit:', code('bash', 'git add forgotten-file.js', 'git commit --amend'))),
    ],
  },
  {
    by: 'priya', age: 6, views: 167, tags: ['mongodb', 'mongoose', 'nodejs'],
    title: 'Mongoose unique: true still allows duplicate emails',
    body: text(
      'My schema says the email is unique, but I now have two users with the same address.',
      code('js', 'const userSchema = new Schema({', '  email: { type: String, unique: true },', '});'),
    ),
    answers: [
      a('ananya', 5, 7, text(
        '`unique` is not a validator. It asks MongoDB to build a **unique index**, and the build fails if duplicates already exist.',
        'Remove the duplicate documents, then restart or call `await User.syncIndexes()`. After that, a duplicate insert throws error code `11000`, which you can catch.',
        'Storing emails with `lowercase: true` also stops `A@x.com` and `a@x.com` counting as different.',
      ), true),
    ],
  },
  {
    by: 'tom', age: 5, views: 121, tags: ['express', 'nodejs'],
    title: 'req.body is undefined in my Express POST route',
    body: text(
      'I send JSON from the browser but the server logs `undefined`.',
      code('js', "app.post('/notes', (req, res) => {", '  console.log(req.body);', '  res.sendStatus(201);', '});'),
    ),
    answers: [
      a('marcus', 2, 6, text(
        'Add the JSON body parser **before** your routes:',
        code('js', 'app.use(express.json());'),
        'Also send the header `Content-Type: application/json` from the client, otherwise the parser skips the request.',
      ), true),
      a('priya', 8, 1, 'Check that you call `JSON.stringify` on the object you pass as `body` to `fetch`.'),
    ],
  },
  {
    by: 'diego', age: 4.5, views: 96, tags: ['javascript', 'arrays'],
    title: 'What is the difference between map and forEach?',
    body: 'Both loop over an array. When should I pick one over the other?',
    answers: [
      a('sara', 1, 7, text(
        '`map` builds a **new array** from what your callback returns. `forEach` returns `undefined` and is only for side effects such as logging.',
        code('js', 'const doubled = [1, 2, 3].map((n) => n * 2); // [2, 4, 6]', '[1, 2, 3].forEach((n) => console.log(n));'),
      ), true),
      a('kenji', 20, 2, 'A quick test: if you plan to use the result, choose `map`.'),
    ],
  },
  {
    by: 'mei', age: 3.5, views: 88, tags: ['python', 'arrays'],
    title: 'How can I remove duplicates from a list but keep the order?',
    body: text('`set()` removes duplicates but shuffles my items.', code('python', "names = ['bo', 'al', 'bo', 'cy', 'al']")),
    answers: [
      a('asha', 4, 5, text('Dictionary keys are unique and remember insertion order:', code('python', 'unique = list(dict.fromkeys(names))  # [\'bo\', \'al\', \'cy\']'), 'This works when the items are hashable, such as strings and numbers.')),
    ],
  },
  {
    by: 'fatima', age: 2.5, views: 73, tags: ['css', 'html'],
    title: 'Why does width 100% plus padding overflow the container?',
    body: text(code('css', '.input {', '  width: 100%;', '  padding: 12px;', '}'), 'The input pokes out of the right side of the form.'),
    answers: [
      a('diego', 3, 4, text('By default `width` excludes padding and border. Switch the sizing model:', code('css', '*, *::before, *::after {', '  box-sizing: border-box;', '}')), true),
    ],
  },
  {
    by: 'ananya', age: 6.5, views: 64, tags: ['sql'],
    title: 'When should I use WHERE and when HAVING?',
    body: 'I get an error when I put `COUNT(*) > 2` inside `WHERE`.',
    answers: [
      a('mei', 11, 5, text(
        '`WHERE` filters rows **before** grouping. `HAVING` filters groups **after** grouping, so it can use aggregates.',
        code('sql', 'SELECT city, COUNT(*) AS people', 'FROM users', 'WHERE active = 1', 'GROUP BY city', 'HAVING COUNT(*) > 2;'),
      ), true),
    ],
  },
  {
    by: 'kenji', age: 1.5, views: 57, tags: ['react'],
    title: 'Why does React warn that each child needs a unique key?',
    body: text(code('jsx', 'return todos.map((todo) => <li>{todo.text}</li>);'), 'The list shows correctly, so does the warning matter?'),
    answers: [
      a('priya', 2, 3, text('It matters. React uses `key` to match items between renders. Use a stable id from your data:', code('jsx', '<li key={todo.id}>{todo.text}</li>'), 'Using the array index can mix up input state when items are reordered or removed.')),
    ],
  },
  {
    by: 'liam', age: 10, views: 39, tags: ['java'],
    title: 'Why do I get NullPointerException when adding to my ArrayList?',
    body: text(code('java', 'private List<String> names;', '', 'public void add(String name) {', '    names.add(name);', '}'), 'The exception points at the `names.add` line.'),
    answers: [],
  },
  {
    by: 'kenji', age: 19, views: 52, tags: ['git'],
    title: 'How do I resolve a merge conflict in package-lock.json?',
    body: 'My teammate and I both installed packages. Now the lock file is full of conflict markers and I am scared to edit it by hand.',
    answers: [],
  },
  {
    by: 'diego', age: 5.5, views: 47, tags: ['css', 'javascript'],
    title: 'CSS transition does not run when I change display from none',
    body: text('I want my menu to fade in, but it just appears.', code('css', '.menu { display: none; opacity: 0; transition: opacity .3s; }', '.menu.open { display: block; opacity: 1; }')),
    answers: [],
  },
  {
    by: 'tom', age: 8.5, views: 28, tags: ['nodejs', 'express'],
    title: 'How should I organise routes as my Express app grows?',
    body: 'My `server.js` is over 600 lines. How do people usually split routes, controllers and database code in a small project?',
    answers: [],
  },
  {
    by: 'priya', age: 4.2, views: 33, tags: ['mongodb', 'sql'],
    title: 'Should comments be embedded in a post or stored separately?',
    body: 'I am designing a blog. Posts can have anywhere from zero to a few thousand comments. Which MongoDB design is better for a beginner project?',
    answers: [],
  },
  {
    by: 'mei', age: 15, views: 61, tags: ['python'],
    title: 'My virtual environment is not picking up installed packages',
    body: 'I ran `pip install requests` after creating a venv, yet running the script says `ModuleNotFoundError`. How can I check which Python is being used?',
    answers: [],
  },
  {
    by: 'liam', age: 2, views: 22, tags: ['java'],
    title: 'What does the static keyword actually mean in Java?',
    body: 'I add `static` until the compiler stops complaining. I would like to understand when a method should really be static.',
    answers: [],
  },
  {
    by: 'fatima', age: 0.9, views: 18, tags: ['javascript', 'html'],
    title: 'Why is my click listener not working on buttons added later?',
    body: text(code('js', "document.querySelectorAll('.delete').forEach((button) => {", "  button.addEventListener('click', removeRow);", '});'), 'Rows that I add after the page loads ignore the click.'),
    answers: [],
  },
  {
    by: 'tom', age: 0.2, views: 6, tags: ['react', 'javascript'],
    title: 'How do I fetch data once when a React component loads?',
    body: 'My request runs twice in development. I used `useEffect` with an empty dependency array, so I expected a single call.',
    answers: [],
  },
  {
    by: 'ananya', age: 18, views: 205, tags: ['nodejs', 'javascript'],
    title: 'What is the difference between dependencies and devDependencies?',
    body: 'Both end up in `node_modules`. Why are there two lists in `package.json`?',
    answers: [
      a('marcus', 10, 6, 'Your app needs `dependencies` while it runs. `devDependencies` are tools used while building or testing, such as a bundler or test runner. A production install with `npm install --omit=dev` skips the second list.', true),
    ],
  },
  {
    by: 'jonas', age: 21, views: 77, tags: ['git'],
    title: 'Please just write my whole assignment for me',
    body: 'It is due tonight and I have not started. Can someone paste a finished solution here? Any language is fine.',
    closed: true,
    answers: [
      a('marcus', 1, 5, 'We are happy to help you get unstuck, but not to do the work for you. Post the part you have tried and what went wrong. Closing this one for now.'),
    ],
  },
];
