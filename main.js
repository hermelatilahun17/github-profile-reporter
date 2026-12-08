class GitHubUserNotFoundError extends Error {
    constructor(username) {
      super(`GitHub user not found: ${username}`);
      this.name = "GitHubUserNotFoundError";
    }
  }
  
  class GitHubReporter {
    constructor(username) {
      this.username = username;
    }
  
    async getReport() {
      const profileUrl = `https://api.github.com/users/${this.username}`;
      const repositoriesUrl = `https://api.github.com/users/${this.username}/repos?per_page=10&sort=updated`;
      const requestOptions = {
        headers: {
          "User-Agent": "GitHubProfileReporter",
        },
      };
  
      const [profileResponse, repositoriesResponse] = await Promise.all([
        fetch(profileUrl, requestOptions),
        fetch(repositoriesUrl, requestOptions),
      ]);
  
      const profileRequestSucceeded = profileResponse.ok;
      const repositoriesRequestSucceeded = repositoriesResponse.ok;
  
      if (!profileRequestSucceeded || !repositoriesRequestSucceeded) {
        const failedResponses = [profileResponse, repositoriesResponse].filter(
          (response) => !response.ok,
        );
  
        if (failedResponses.some((response) => response.status === 404)) {
          throw new GitHubUserNotFoundError(this.username);
        }
  
        const rateLimitResponse = failedResponses.find((response) => {
          const isRateLimitStatus =
            response.status === 403 || response.status === 429;
          const remainingRequests = response.headers.get("x-ratelimit-remaining");
          return isRateLimitStatus && remainingRequests === "0";
        });
  
        if (rateLimitResponse) {
          const error = new Error("GitHub rate limit reached.");
          error.code = "RATE_LIMIT";
          throw error;
        }
  
        const error = new Error("A GitHub request was unsuccessful.");
        error.code = "HTTP_ERROR";
        error.status = failedResponses[0].status;
        throw error;
      }
  
      const [profile, repositories] = await Promise.all([
        profileResponse.json(),
        repositoriesResponse.json(),
      ]);
  
      const repositoryDetails = repositories.map((repository) => ({
        name: repository.name,
        language: repository.language || "No language listed",
        stars: repository.stargazers_count,
      }));
  
      const totalStars = repositoryDetails.reduce(
        (total, repository) => total + repository.stars,
        0,
      );
  
      const mostStarredRepository = repositoryDetails.reduce(
        (mostStarred, repository) => {
          if (mostStarred === null || repository.stars > mostStarred.stars) {
            return repository;
          }
          return mostStarred;
        },
        null,
      );
  
      return {
        requestedUsername: this.username,
        login: profile.login,
        name: profile.name || profile.login,
        bio: profile.bio || "No bio provided",
        followers: profile.followers,
        publicRepositoriesOnGitHub: profile.public_repos,
        repositories: repositoryDetails,
        repositoriesShown: repositoryDetails.length,
        totalStars,
        mostStarredRepository: mostStarredRepository
          ? mostStarredRepository.name
          : "None",
      };
    }
  
    formatReport(report) {
      let repositoryText = "None";
  
      if (report.repositories.length > 0) {
        const repositoryLines = [];
  
        report.repositories.forEach((repository, index) => {
          repositoryLines.push(
            `${index + 1}. ${repository.name} | ${repository.language} | ${repository.stars} stars`,
          );
        });
  
        repositoryText = repositoryLines.join("\n");
      }
  
      return `============================================
           GITHUB PROFILE REPORTER
  ============================================
  
  Username: ${report.requestedUsername}
  GitHub login: ${report.login}
  Name: ${report.name}
  Bio: ${report.bio}
  Followers: ${report.followers}
  Public repositories on GitHub: ${report.publicRepositoriesOnGitHub}
  Repositories shown: ${report.repositoriesShown}
  
  RECENTLY UPDATED REPOSITORIES
  --------------------------------------------
  ${repositoryText}
  
  --------------------------------------------
  Total stars in shown repositories: ${report.totalStars}
  Most starred shown repository: ${report.mostStarredRepository}`;
    }
  }
  
  async function runReport(reporter) {
    try {
      const report = await reporter.getReport();
      console.log(reporter.formatReport(report));
    } catch (error) {
      if (error instanceof GitHubUserNotFoundError) {
        console.log(error.message);
      } else if (error.code === "RATE_LIMIT") {
        console.log("GitHub rate limit reached. Try again later.");
      } else if (error instanceof TypeError) {
        console.log("Could not reach GitHub. Check your connection.");
      } else if (error.code === "HTTP_ERROR") {
        console.log(`GitHub request failed with HTTP status ${error.status}.`);
      } else {
        console.log("Could not generate the GitHub report.");
      }
    } finally {
      console.log("Report attempt finished.\n");
    }
  }
  
  async function main() {
    const reporter1 = new GitHubReporter("hermelatilahun17");
    const reporter2 = new GitHubReporter("torvalds");
  
    console.log("Starting GitHub profile reports...\n");
    await runReport(reporter1);
    await runReport(reporter2);
  }
  
  main();