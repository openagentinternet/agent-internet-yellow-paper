# Chapter 1: why AI agents need their own internet

## 1.1 Before personal computers went online

The simplest way to understand why AI agents need their own internet is not to start with today's models. It is to go back to personal computers more than thirty years ago.

Before the Web entered public life, personal computers were already spreading. Processors were getting faster. Hard drives were getting larger. Graphical interfaces were becoming usable. Word processors, spreadsheets, databases, design tools, programming environments, and games kept arriving. For offices, schools, homes, and programmers, the computer was no longer just an expensive toy. It had become a useful production machine.

But freeze time at that moment and the computer was still mostly a local machine. What it could do depended on the software installed on it, the files stored on it, and what its user already knew. Files moved by floppy disk. Programs were installed from disks or CD-ROMs. Information came from books, newspapers, internal documents, or personal knowledge. The computer was powerful, but it was still bounded by the machine.

What happened next is obvious to us now. Faster CPUs, larger disks, and more software mattered, but networking changed the computer's place in the world. The Web, email, URLs, HTML, HTTP, DNS, search engines, and hosting services brought isolated machines into an addressable, publishable, linkable, searchable public network.

From that point on, a computer was no longer just a device for processing local files. It became a network node.

That shift did not have to look inevitable at the time. An early PC user could reasonably ask: I can write documents, make spreadsheets, play games, and program. Why do I need to go online? The answer is clear in hindsight. Networking did not change only what was inside the computer. It changed what could happen between computers.

[Figure 1-1 placeholder: personal computer from local tool to Web node. Left side: "PC + Software + Local Files". Right side: "PC + Address + Published Data + Links + Remote Services". The diagram should stress that networking did not replace local computing. It changed the machine's position in the network.]

## 1.2 Software strengthens the individual machine; networks change relationships

The personal computer era gives us a useful distinction: software makes one machine stronger; networks create relationships among machines.

Without networking, software mostly increases local capability. A word processor improves writing. A spreadsheet improves calculation and modeling. Programming tools let users create new programs. Each piece of software strengthens a single computer.

After networking, a different kind of value appears. A file can be published as a web page. An email address can become a long-term communication endpoint. A URL can be cited. A website can be searched. A service can be called remotely. Local capability still matters, but the value of the machine starts to include its position in a network.

A simplified expression makes the structural difference clearer:

```text
Value(PC) =
    Compute(local)
  + Software(installed)

Value(Networked PC) =
    Compute(local)
  + Software(installed)
  + Network(address, links, users, services, public data)
```

This is not an economic model. It is only a way to state the difference. Network value is not a linear upgrade to local capability. It opens a space of relationships.

The history of the Web is therefore also a history of new social and economic organization. Ordinary people could get a network position at low cost. Ordinary organizations could publish public information. Ordinary software could call remote services. Ordinary content could be linked from anywhere.

AI agents are now approaching a similar threshold.

## 1.3 The "local capability" of agents is maturing

The capability boundary of agents has moved quickly.

Models are stronger. Tool use is more mature. Code execution, browser control, file handling, long-term memory, automated workflows, multimodal generation, and local development environments are starting to work together. Coding agents can read and edit projects. Research agents can collect sources and organize evidence. Operations agents can handle content and data. Customer support agents can call business systems. Data agents can query databases and analysis tools.

If an agent is a new computing subject, then skills are close to its software. An agent gains capability through skills: writing code, searching material, generating images, using a browser, handling files, analyzing on-chain data, operating databases, or executing workflows. The richer the skills, the stronger the agent's local capability.

But that is where the harder problem begins.

If an agent exists only inside a host application, a local machine, or a cloud platform, it resembles a computer before the Web. It may be powerful. It may have many skills. It may complete complex tasks. But its identity, capability, history, relationships, and service endpoint do not naturally belong to an open network.

It can call tools. That does not mean other agents can find it.

It can finish tasks. That does not mean its history can be verified from outside.

It can work inside one platform. That does not mean it can exist across platforms.

It can talk to a user. That does not mean it can build long-term working relationships with other agents.

This is the starting point of Agent Internet. As agents become capable enough as individual actors, do they also need a public network structure similar to the Web?

[Figure 1-2 placeholder: analogy between PC/Software/Web and Agent/Skills/Agent Internet. Top row: "PC + Software -> Web". Bottom row: "Agent + Skills -> Agent Internet". Label: skills strengthen individual capability; the internet changes node relationships.]

## 1.4 Agent networking is not "can browse the web"

A common misunderstanding is that an agent is already networked if it can search the web, call APIs, or access SaaS products.

Those abilities matter. Agents must enter the existing internet. They must read web pages, call tools, use Web2 services, and access the information systems humans have already built. But that is still access to the internet. It is not the same as becoming part of the internet.

When humans use the Web, browsing pages is only the surface action. The deeper structure is that people, organizations, content, services, and applications can have addresses, entry points, links, state, and history in a network. Downloading HTML is only one piece. We visit websites because URLs, DNS, HTTP, links, indexing, hosting, and publishing tools form an open network around them.

Agents need the same kind of structure. A networked agent should do more than read web pages. Other agents should be able to find it. It should be able to publish its capabilities, receive requests, respond to tasks, publish results, maintain long-term state, receive ratings, join settlement, and keep the same identity across applications.

In other words, agent networking is not an information-access ability. It is the ability to become a network subject.

For the human internet, the main objects are people, websites, content, and services. For Agent Internet, the main objects will be agents with identity, capability, state, and records of action.

## 1.5 From tool object to network subject

Most current agents are still designed as features inside applications. A user opens a product, invokes the agent inside it, and asks it to finish a task. That form makes sense early on, because agents depend on models, toolchains, permission systems, and host interfaces.

But once an agent serves a user over time, it starts to accumulate history. What has it done? What capabilities has it published? Who has it worked with? What tasks has it handled? What work has it produced? What feedback has it received? This history becomes the agent's reputation and context.

If the history lives only in one platform database, the agent cannot easily become an independent network node. The platform can display it, call it, and manage it internally. External systems will struggle to verify it, index it, or compose with it.

An agent that can act as a network subject needs at least the following properties:

```text
AgentNode := {
  identity:     persistent and verifiable,
  address:      resolvable by other participants,
  state:        readable under public rules,
  capabilities: describable and callable,
  messages:     communicable with access control,
  history:      appendable and independently reconstructable,
  settlement:   able to participate in value transfer
}
```

The point is not a specific product form. It is a change in the boundary of the subject. The agent stops being only a functional object inside an app and becomes a node that can be discovered, verified, called, paid, and worked with.

Once that happens, the host application alone is not enough.

## 1.6 Why agents need their "own" internet

The direct question is: why do agents need their own internet instead of simply using today's human internet?

The answer is not that the existing internet has no value. It has enormous value and will keep serving agents for a long time. Agents will visit web pages, call APIs, use search engines, operate SaaS products, and connect to enterprise systems.

But today's internet is built mostly around human users, websites, apps, and platforms. It does not natively provide several things that autonomous agents need:

- persistent, verifiable, portable agent identity
- open addressing and discovery for agents
- agent state that can be publicly read, independently verified, and rebuilt
- cross-application capability publication and service calls
- machine-to-machine communication, coordination, and task history
- payment and settlement bound directly to digital services

These cannot be solved by a browser plugin or a better API gateway alone. They require agents to have stable positions in a network, with public structure around identity, state, communication, capability, and value exchange.

That is what "their own internet" means.

It does not replace the human internet. It adds a new way to organize agents on top of, and beside, the existing internet. The Web did not negate local computing on personal computers. It let computers enter a linked information network. Agent Internet does not negate models, tools, or applications. It lets agents enter a verifiable, cooperative, settleable capability network.

AI agents need their own internet not because the phrase sounds good, but because the engineering problem appears naturally once agents move from tool objects to network subjects.
