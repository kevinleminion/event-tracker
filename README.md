# CPSC471-Event-Tracker
**Authors:** Anthony Silva - UCID 30214213, Dan Medjnoun - UCID 30243914, Jordan Tran - UCID 30240733




Step-by-Step guide on getting the Event Tracker to work: 

(written for Windows 11 vsCode)


**Step 1:**
---
<details><summary>Click to expand</summary>
clone the Git REPO:

```git clone git@csgit.ucalgary.ca:dan.medjnoun/cpsc471-event-tracker.git ```
</details>

---
**Step 2:**
---
<details><summary>Click to expand</summary>
Install or configure your Oracle c21 XE database;
[https://www.oracle.com/database/technologies/xe-downloads.html](https://www.oracle.com/database/technologies/xe-downloads.html)

Follow the standard installation guide.

Afterwards run the following in powershell after running ```sqlplus / as sysdba```

`ALTER SESSION SET CONTAINER = XEPDB1;`

(you should get)

> Session altered.



Next execute: 
```
CREATE USER eventTracker_user IDENTIFIED BY "custom_Pass"
  2  DEFAULT TABLESPACE users
  3  QUOTA 100M ON users;
```


(you should get)
> User created.

Next execute: 
```
GRANT CREATE SESSION, CREATE TABLE, CREATE SEQUENCE, CREATE VIEW TO eventTracker_user;
```
(you should get)
> Grant succeeded.


THEN install the Oracle SQL Developer for VSCode Extension by Oracle Corporation.

Go to the newly added database section on the sidebar, and click add database:

Select Oracle, then fill out the details with username as `eventTracker_user` and password as the password you chose(if you did not change anything from these instructions it is `custom_Pass`)

You can use `lsnrctl status` to check which IP you Oracle listener is on (default is 127.0.0.1) and if it is on.

 <details><summary>Common solutions to errors you may encounter in order of accessability: Click to expand</summary>

- run `lsnrctl start` in powershell if the listener is off

- run `startup` through sqlplus (might need to run `shutdown` to restart database)

- restarting the Oracle Listner in Services (access through running _services.msc_ in run (Windows+R))).

</details>

Input the same details into the SQL developer sidebar section about database connections to create a new connection.

Right click your new connection and add a sql Worksheet. 

copy the content **create_tables.sql** over
then run it(5th button Run in SQLcl),
repeat with the **seed.sql** content

The Oracle DB should now be ready.
</details>

---
**Step 3:**
---
<details><summary>Click to expand</summary>
This step is only needed if you run into errors in step 4 due to configuration differences.

Two main config files:
1. `src\spring\src\main\resources\application.properties`

This needs to be changed to hold any custom database username, passwords, ports, and IPs.

2. `src\cpsc471-event-tracker\.env.local`

This should be set to false to properly connect to the Oracle database.
</details>

---
**Step 4:**
---

<details><summary>Click to expand</summary>
create a terminal, and **cd** to `.\src\spring\`

run(backend):
```
.\mvnw.cmd spring-boot:run 
```
open another terminal, and **cd** to `.\src\cpsc471-event-tracker\`

 run(front-end):
```
npm install vite
npm run dev  
```
With this the Event Tracker should be running!
</details>
