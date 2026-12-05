---
title: "Your AI coding agent needs a sandbox, not a pep talk"
description: "Coding agents can now run commands, install packages and touch real systems. A practical, tool-agnostic checklist for giving them access without giving them everything."
date: "2026-12-05"
draft: false
---

Most advice about AI coding agents is about getting better output: write a better prompt, give it more context, pick a better model. That matters. But a different question matters more once the agent can do things instead of just suggest them: **what is the worst thing it can do from where it's standing?**

An agent that can run shell commands, install dependencies, read your environment variables and call APIs is not an autocomplete. It is a process running with your permissions, steered by text it reads along the way. You wouldn't hand a new hire on day one the production database password, an unrestricted laptop and "just be careful." You'd give them a scoped account, a safe environment and a review step.

This post is a practical checklist for doing the same with an agent. It isn't tied to any one tool, because the principles don't change when the tool does.

## Why this is on the radar now

In November, Gartner listed [six software engineering trends](https://www.architectureandgovernance.com/applications-technology/beyond-the-coding-agent-gartner-identifies-six-trends-that-could-rewrite-software-engineering/) at its IT Symposium. Two of them are directly about this. Its forecast is that 70% of enterprises will isolate agentic development workflows in preproduction environments by 2030, up from 10% in 2026, and that organizations using what it calls "harness" infrastructure, the environment, knowledge and standards an agent works within, will see fewer post-deployment defects by 2028.

Treat forecasts as forecasts. The direction is the useful part: autonomy goes up, so the boundaries around it have to be designed rather than assumed.

## 1. Put it somewhere it can break things safely

The cheapest control is location. Run the agent in a container, a dev VM or a throwaway checkout, not in your main working directory with your whole home folder visible.

- Use a separate working copy (a git worktree or a fresh clone) so a bad run is a `rm -rf` of a folder, not a recovery project.
- Give the environment only the files the task needs. If it doesn't need your SSH keys, your cloud config or your browser profile, they shouldn't be mounted.
- Keep the network closed by default and open specific destinations (the package registry, your git host) rather than leaving everything reachable.

If something goes wrong in a sandbox, you delete the sandbox. If it goes wrong on your laptop, you find out what it touched.

## 2. Least-privilege credentials, always

Assume anything the agent can read, it can leak, whether by mistake or because something it read told it to. So the question for every credential is whether the agent needs it at all.

- **Use separate credentials for agents.** Never reuse your personal token. A dedicated, revocable identity is easy to rotate and easy to audit.
- **Scope them tightly.** Read-only where read-only is enough: a replica or a staging database, a repo token with no admin rights, an API key with a spend cap.
- **Prefer short-lived tokens** over long-lived keys sitting in an `.env` file.
- **Keep production out of reach.** Preproduction is the point. If an agent genuinely needs to look at production, give it a read-only view and a person in the loop.

## 3. Decide what needs a human, in advance

Most agent tools let you choose which actions run automatically and which ask first. Make that choice deliberately instead of clicking "allow" until the prompts stop.

A reasonable default split:

- **Run freely:** reading files, searching, running the test suite and linters, formatting.
- **Ask first:** installing or upgrading dependencies, any network call to a new host, editing CI config, database migrations, anything that writes outside the working copy.
- **Never automatic:** force-pushing, deleting branches, touching production, changing permissions or secrets.

The failure mode of constant approval prompts is people approving everything. The fix is fewer, better-chosen prompts, not more of them.

## 4. Treat everything the agent reads as untrusted

This is the one people underestimate. An agent follows instructions in the text it's given. That includes text you didn't write: an issue body, a web page, a README in a dependency, a code comment, a log line, a pull request description. Any of those can contain instructions aimed at the agent, and a model can't reliably tell "content to analyze" from "orders to follow."

Simon Willison has a useful name for the dangerous combination, the [lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/): access to private data, exposure to untrusted content, and a way to send data out. Each is fine alone. All three together means a malicious sentence in a web page can become a data leak.

So design to break the triangle:

- If the agent reads untrusted content, don't also hand it secrets.
- If it has secrets, don't also give it open outbound network access.
- If it needs all three, put a human approval step in front of anything that leaves the machine.

## 5. Watch what it adds to your supply chain

Agents add dependencies quickly and without much suspicion. Two things to guard:

- **Hallucinated package names.** Models sometimes suggest packages that don't exist. Attackers can register those names and wait. Verify that a new dependency is real, maintained and the one you meant before it lands.
- **Install scripts and transitive dependencies.** Review the lockfile diff, not just `package.json`. A one-line change can pull in dozens of packages.

Pin versions, require a human review on any dependency change, and let your existing scanning run in CI as usual. The agent doesn't get a pass.

## 6. Let CI be the judge, and a person be the gate

An agent's confidence tells you nothing about whether its change is correct. Your checks do.

- Make the agent open a pull request rather than push to a protected branch, and **never let it merge its own work.**
- Keep changes small. A 50-line diff gets read; a 2,000-line diff gets approved.
- Run the same tests, type checks and linters you'd run for any contributor, and add tests for the behavior the agent changed.
- For AI features inside the product, test behavior with evaluations: a set of inputs and criteria for acceptable output. Gartner expects evaluation-driven development to go from under 20% of teams in 2026 to 70% by 2028. Traditional assertions struggle when the same input can produce different answers.

## 7. Write the harness down

The "harness" is everything that shapes what the agent does before it types a line: the instructions file, your conventions, the commands to build and test, the things it must never touch. Most tools read a project-level file for this.

Put the boring rules in it: how to run the tests, which directories are generated, which actions need approval, what your naming and error-handling conventions are. It improves output, and it also makes the boundaries visible and reviewable like any other code. A rule that lives only in your head is not a control.

## 8. Keep a record and a kill switch

You need to be able to answer "what did it do?" after the fact.

- Keep the transcript or command log for each session.
- Use distinct credentials per agent or per task, so revoking one doesn't break everything else.
- Know how to stop a run and revoke its access quickly, and practice it once before you need it.

## A short checklist

Before you give an agent real access, check that:

1. It runs in an isolated environment with only the files it needs.
2. It has its own scoped, revocable, preferably short-lived credentials.
3. Production is out of reach, or read-only with a person in the loop.
4. Risky actions require approval, and the approval list is deliberate.
5. It can't combine private data, untrusted input and outbound access without a human gate.
6. New dependencies are reviewed by a person.
7. It works through pull requests and CI, and cannot merge.
8. The rules it follows are written down in the repo.
9. You can see what it did and stop it fast.

None of this is about distrusting the technology. It's the same discipline we already apply to people and to services: give the least access that gets the job done, make the boundaries explicit, and keep a way to see and undo what happened. The agents are getting more capable. The sandbox is what lets you use that capability without losing sleep over it.
