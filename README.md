# CPSC471-Event-Tracker

Step by Step to get the Event Tracker to work: (Guide written for Windows vsCode)
Step 1:
clone the Git REPO:
Step 2: 
Install or configure your Oracle c21 XE database;
Follow the standard installation guide then run the following as sqlplus / as sysdba
SQL> ALTER SESSION SET CONTAINER = XEPDB1;
(you should get)
Session altered.

SQL> CREATE USER eventTracker_user IDENTIFIED BY "custom_Pass"
  2  DEFAULT TABLESPACE users
  3  QUOTA 100M ON users;
(you should get)
User created.

SQL> GRANT CREATE SESSION, CREATE TABLE, CREATE SEQUENCE, CREATE VIEW TO eventTracker_user;
(you should get)
Grant succeeded.

THEN install the Oracle SQL Developer for VSCode Extension by Oracle Corporation.
Go to the newly added database section on the sidebar, and click add database:
Select Oracle, then fill out the details with username as eventTracker_user and password as the password you chose(if you did not change anything from these instructions it is custom_Pass)

You can use 'lsnrctl status' to check which ip you oracle listener is on.
(Common solutions to errors: run startup; through sqlplus, run lsnrctl start if the listener is off)

Repeat the steps with the SQL developer sidebar section about database connections.

Right click your new connection and add a sql Worksheet. 
copy the content create_tables.sql over
then run it(5th button Run in SQLcl),
repeat with the seed.sql content

The Oracle DB should now be ready.
Step 3:
Configure the following files to access your Oracle c21 XE database
	(If you do not have a local database, you can follow Oracle's steps and configure it here: [https://www.oracle.com/database/technologies/xe-downloads.html]
	[FILES NEEDED TO CONFIGURE; PORTS & STUFF]
Step 4:
(update src\spring\src\main\resources\application.properties to hold the info from step 3)
create a terminal, and cd to .\src\spring
run(backend):
.\mvnw.cmd spring-boot:run 

open another terminal, and cd to .\src\cpsc471-event-tracker\
and run(front-end):
npm install vite
npm run dev  


<!-- 

## Getting started

To make it easy for you to get started with GitLab, here's a list of recommended next steps.

Already a pro? Just edit this README.md and make it your own. Want to make it easy? [Use the template at the bottom](#editing-this-readme)!

## Add your files

* [Create](https://docs.gitlab.com/user/project/repository/web_editor/#create-a-file) or [upload](https://docs.gitlab.com/user/project/repository/web_editor/#upload-a-file) files
* [Add files using the command line](https://docs.gitlab.com/topics/git/add_files/#add-files-to-a-git-repository) or push an existing Git repository with the following command:

```
cd existing_repo
git remote add origin https://csgit.ucalgary.ca/dan.medjnoun/cpsc471-event-tracker.git
git branch -M main
git push -uf origin main
```

## Integrate with your tools

* [Set up project integrations](https://csgit.ucalgary.ca/dan.medjnoun/cpsc471-event-tracker/-/settings/integrations)

## Collaborate with your team

* [Invite team members and collaborators](https://docs.gitlab.com/user/project/members/)
* [Create a new merge request](https://docs.gitlab.com/user/project/merge_requests/creating_merge_requests/)
* [Automatically close issues from merge requests](https://docs.gitlab.com/user/project/issues/managing_issues/#closing-issues-automatically)
* [Enable merge request approvals](https://docs.gitlab.com/user/project/merge_requests/approvals/)
* [Set auto-merge](https://docs.gitlab.com/user/project/merge_requests/auto_merge/)

## Test and Deploy

Use the built-in continuous integration in GitLab.

* [Get started with GitLab CI/CD](https://docs.gitlab.com/ci/quick_start/)
* [Analyze your code for known vulnerabilities with Static Application Security Testing (SAST)](https://docs.gitlab.com/user/application_security/sast/)
* [Deploy to Kubernetes, Amazon EC2, or Amazon ECS using Auto Deploy](https://docs.gitlab.com/topics/autodevops/requirements/)
* [Use pull-based deployments for improved Kubernetes management](https://docs.gitlab.com/user/clusters/agent/)
* [Set up protected environments](https://docs.gitlab.com/ci/environments/protected_environments/)

***

# Editing this README

When you're ready to make this README your own, just edit this file and use the handy template below (or feel free to structure it however you want - this is just a starting point!). Thanks to [makeareadme.com](https://www.makeareadme.com/) for this template.

## Suggestions for a good README

Every project is different, so consider which of these sections apply to yours. The sections used in the template are suggestions for most open source projects. Also keep in mind that while a README can be too long and detailed, too long is better than too short. If you think your README is too long, consider utilizing another form of documentation rather than cutting out information.

## Name
Choose a self-explaining name for your project.

## Description
Let people know what your project can do specifically. Provide context and add a link to any reference visitors might be unfamiliar with. A list of Features or a Background subsection can also be added here. If there are alternatives to your project, this is a good place to list differentiating factors.

## Badges
On some READMEs, you may see small images that convey metadata, such as whether or not all the tests are passing for the project. You can use Shields to add some to your README. Many services also have instructions for adding a badge.

## Visuals
Depending on what you are making, it can be a good idea to include screenshots or even a video (you'll frequently see GIFs rather than actual videos). Tools like ttygif can help, but check out Asciinema for a more sophisticated method.

## Installation
Within a particular ecosystem, there may be a common way of installing things, such as using Yarn, NuGet, or Homebrew. However, consider the possibility that whoever is reading your README is a novice and would like more guidance. Listing specific steps helps remove ambiguity and gets people to using your project as quickly as possible. If it only runs in a specific context like a particular programming language version or operating system or has dependencies that have to be installed manually, also add a Requirements subsection.

## Usage
Use examples liberally, and show the expected output if you can. It's helpful to have inline the smallest example of usage that you can demonstrate, while providing links to more sophisticated examples if they are too long to reasonably include in the README.

## Support
Tell people where they can go to for help. It can be any combination of an issue tracker, a chat room, an email address, etc.

## Roadmap
If you have ideas for releases in the future, it is a good idea to list them in the README.

## Contributing
State if you are open to contributions and what your requirements are for accepting them.

For people who want to make changes to your project, it's helpful to have some documentation on how to get started. Perhaps there is a script that they should run or some environment variables that they need to set. Make these steps explicit. These instructions could also be useful to your future self.

You can also document commands to lint the code or run tests. These steps help to ensure high code quality and reduce the likelihood that the changes inadvertently break something. Having instructions for running tests is especially helpful if it requires external setup, such as starting a Selenium server for testing in a browser.

## Authors and acknowledgment
Show your appreciation to those who have contributed to the project.

## License
For open source projects, say how it is licensed.

## Project status
If you have run out of energy or time for your project, put a note at the top of the README saying that development has slowed down or stopped completely. Someone may choose to fork your project or volunteer to step in as a maintainer or owner, allowing your project to keep going. You can also make an explicit request for maintainers. -->
