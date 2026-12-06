# GitHub Profile Reporter

## About the Project

This console program fetches a public GitHub profile and up to ten recently updated public repositories for each of two developers. It uses these GitHub REST API endpoints:

- `GET https://api.github.com/users/USERNAME`
- `GET https://api.github.com/users/USERNAME/repos?per_page=10&sort=updated`

## Features

- Reports on two public GitHub users.
- Lists recently updated public repositories.
- Summarizes repository star counts.
- Handles missing users, rate limits, and network errors.

## Technologies Used

- JavaScript
- Node.js 22 or later
- GitHub REST API

## Week 2 Concepts Demonstrated

- **Promises:** Each `fetch()` returns a promise. A request promise is pending while GitHub is responding, fulfilled when a `Response` arrives, or rejected if the request cannot complete. An HTTP error such as 404 still fulfills the `fetch()` promise with a `Response`; the program checks its status separately.
- **async/await:** `getReport()` is asynchronous. The starting message prints before the program awaits the network responses. While the requests are pending, Node.js can handle other work; the program does not wait in a blocking loop.
- **Promise.all():** The profile and repository requests do not depend on each other, so they start in parallel. `Promise.all()` returns results in the same order as its input promises, even if the requests finish in a different order.
- **try/catch/finally:** `runReport()` catches failures at the calling boundary and its `finally` block prints `Report attempt finished.` after every attempt.
- **throw and a custom error class:** `getReport()` throws `GitHubUserNotFoundError` for a 404. A 403 or 429 response with `x-ratelimit-remaining` equal to `0` is reported as a rate limit. A rejected `fetch()` is treated as a network failure.
- **A class with two separate instances:** `GitHubReporter` stores its username in `this.username`. `reporter1` and `reporter2` each hold their own username and create their own report object. API responses and the returned report are ordinary JavaScript objects, not `GitHubReporter` instances.

The program uses `map()` to shape repository data, `reduce()` to total stars and find the most-starred repository, and `forEach()` to format repository lines. These array-method callbacks run synchronously for each array item; they are different from an asynchronous callback that runs later after an operation such as a network request completes.

An alternative promise-chain version of consuming `getReport()` is shown below. It is an example only and is not run by the application:

```js
reporter1
  .getReport()
  .then((report) => console.log(reporter1.formatReport(report)))
  .catch((error) => console.log(error.message))
  .finally(() => console.log("Report attempt finished."));
```

The actual program uses `async`/`await` and does not automatically retry rate-limited requests.

## Questions

1. **Why can the profile and repository requests run in parallel?** Neither request needs the result of the other, so `Promise.all()` starts both together. Its result positions stay in input order regardless of completion order.
2. **Why do you await `response.json()` after awaiting `fetch()`?** `fetch()` first resolves to the HTTP response. Reading and parsing its body is a separate asynchronous operation, so `response.json()` returns another promise.
3. **How does an HTTP 404 differ from a rejected `fetch()` request?** A 404 is an HTTP response, so `fetch()` fulfills and the program can inspect `response.ok` and `response.status`. A rejected `fetch()` means the request did not produce a response, such as when the network is unavailable.
4. **What does `this.username` refer to for each reporter instance?** It is the username stored by that particular `GitHubReporter` object and is used to build that object's requests and report.
5. **Which callbacks appear in your program, and when do they run?** `map()`, `reduce()`, `filter()`, `some()`, `find()`, and `forEach()` receive callbacks that run synchronously as their arrays are processed. They are not asynchronous callbacks; `await` handles the network promises.

## How to Run

1. Install Node.js 22 or later and connect to the internet.
2. Clone or download this repository.
3. Run `node main.js` from the project directory.
4. To change the users, edit the two usernames passed to `new GitHubReporter(...)` near the bottom of `main.js`.

## Sample Output

Excerpt from a successful live run on December 6, 2026. GitHub values can change between runs.

```text
Starting GitHub profile reports...

Username: octocat
GitHub login: octocat
Name: The Octocat
Bio: No bio provided
Followers: 25558
Public repositories on GitHub: 8
Repositories shown: 8

RECENTLY UPDATED REPOSITORIES
1. git-consortium | No language listed | 640 stars
2. Hello-World | No language listed | 4095 stars
3. Spoon-Knife | HTML | 14264 stars
...
Total stars in shown repositories: 22871
Most starred shown repository: Spoon-Knife
Report attempt finished.
```

For a missing username, the program prints:

```text
GitHub user not found: made-up-user-123456
Report attempt finished.
```

## Author

Hermela Tilahun

## Project Context

BeXpert - Week 2 Asynchronous JavaScript Fundamentals