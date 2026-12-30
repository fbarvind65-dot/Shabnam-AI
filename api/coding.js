function answerCoding(text) {
  const q = String(text || '').trim();
  if (/^(hi|hello|hey|namaste|नमस्ते)$/i.test(q)) return 'Namaste! Shabnam Coding Specialist Mode mein hai. Code, bug, test ya app task bhejo.';
  if (/ethical hacking|cybersecurity|हैकिंग|साइबर सुरक्षा/i.test(q)) return 'Main authorized defensive security, secure coding aur code review mein madad karungi. Unauthorized access, malware ya credential theft mein nahi.';
  if (!/code|coding|program|debug|error|bug|test|\\bapp\\b|application|android|website|\\bapi\\b|database|github|build|deploy|कोड|प्रोग्राम|ऐप|वेबसाइट|एरर|डिबग|गिटहब/i.test(q)) return 'Shabnam ab Coding Specialist Mode mein hai. Main programming, debugging, testing, Android, web, API aur GitHub tasks par focus karti hoon.';
  if (/hello world|first program|पहला प्रोग्राम/i.test(q)) {
    if (/kotlin/i.test(q)) return 'Kotlin:\n```kotlin\nfun main() { println("Hello, world!") }\n```';
    if (/javascript|\bjs\b/i.test(q)) return 'JavaScript:\n```javascript\nconsole.log("Hello, world!");\n```';
    return 'Python:\n```python\nprint("Hello, world!")\n```';
  }
  if (/debug|fix|error|bug|गलती|एरर|ठीक करो/i.test(q)) return 'Exact error/stack trace, related code aur expected vs actual output bhejo. Main root cause, patch aur regression test dungi; bina test kiye fix-pass claim nahi karungi.';
  if (/test|testing|टेस्ट|जाँच/i.test(q)) return 'Main unit, boundary, invalid-input, error-path aur regression tests banaungi. Existing code aur test framework bhejo.';
  if (/review|audit|check|optimize|refactor|जाँचो|समीक्षा/i.test(q)) return 'Main correctness, edge cases, readability, performance, security aur test coverage review karungi. File ya code bhejo.';
  if (/build|create|make|develop|बनाओ|बनाना/i.test(q)) return 'Main requirements, architecture, implementation, tests aur build verification par kaam karungi. Project files ya repository ka context bhejo. Is local Core mein full generative coding model abhi nahi hai.';
  return 'Coding task samajh aaya. Exact requirement, language, relevant files aur expected result bhejo. Dhyan rahe: current local Core mein full generative coding model abhi nahi hai.';
}
module.exports = { answerCoding };
