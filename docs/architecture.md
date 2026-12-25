# Architecture

In the levels of the [C4 model](https://c4model.com). The API has
[its own page](https://github.com/ArielMAJ/finances-backend/blob/main/docs/architecture.md), with how a login works. A
change that makes one of these diagrams wrong also changes the diagram, in the same pull request.

## 1. Context

```mermaid
flowchart LR
    person(["Person<br/><i>keeps track of expenses and incomes</i>"])
    finances["Finances Manager<br/><i>website and API</i>"]
    person -->|"uses, in the browser"| finances
```

## 2. Containers

```mermaid
flowchart LR
    person(["Person"])
    subgraph finances ["Finances Manager"]
        site["Website<br/><i>Angular, this repository, on Vercel</i>"]
        api["API<br/><i>Spring Boot, finances-backend</i>"]
        data[("Data of the API")]
    end
    person -->|HTTPS| site
    site -->|"JSON over HTTPS, with the login in a cookie"| api
    api --> data
```

The website is only static files. What people save is always in the API: the browser keeps the language, the mode, and
until when the login lasts.

## 3. Components of the website

```mermaid
flowchart TD
    guards["Guards<br/><i>who can open each page</i>"] --> pages["Pages<br/><i>login, register, dashboard, settings</i>"]
    pages --> components["Components<br/><i>dialogs, fields, switches</i>"]
    pages --> services["AccountService<br/>TransactionService"]
    components --> services
    components --> i18n["Texts of each language"]
    pages --> i18n
    guards --> session["SessionService<br/><i>until when somebody is logged in</i>"]
    services --> interceptor["apiInterceptor<br/><i>sends the cookie, and limits the time</i>"]
    interceptor -->|"refused: the login ended"| session
    interceptor -->|HTTPS| api["API"]
```

The login is in a cookie that no script can read. When the API refuses a request because the login ended, the page goes
back to the login and says why.
