# Donazion
## By Nick Wirth, Peter Seyouri, Alfred Gabriel, and Vance Penny
## CS3733 - Software Engineering


The Organization has a dashboard where they can see the total donation centers, categories, and category items. The category page lists the categories, allows the organization to add and remove categories and bulk upload category items using a csv file. 

Donation Centers can register themselves using an username, email and password. Then they can add there donation center name, street address, and GPS longitude and latitude. The dashboard allows the donation center to see the total number of items in there inventory as well as the value of those items. They can also remove their donation center.

Donors need no login to be able to find donation centers in their area. They can find one by entering a zip code and can view centers on a map. They can also search which donation centers need which items. Then, they can select a donation center to prepare a box for them. They can select from the organization's categories and the items in that category. They also say the value of that item. They can them submit their box to the donation center and are given a receipt.


The client side of Donazion is made with React + Next.js. The server side is made with Amazon Web Services using CDK Lambda, API Gateway, S3 + Amplify, RDS, and Amazon Cognito.