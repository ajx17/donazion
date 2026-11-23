CREATE TABLE IF NOT EXISTS Categories (
  name VARCHAR(32) NOT NULL,
  PRIMARY KEY (name)
);

CREATE TABLE IF NOT EXISTS CategoryItems (
  itemId INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  category VARCHAR(32) NOT NULL,
  lowPrice DOUBLE NOT NULL,
  highPrice DOUBLE NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (itemId),
  UNIQUE (name),
  FOREIGN KEY (category) REFERENCES Categories(name)
);

CREATE TABLE IF NOT EXISTS DonationCenters (
  donationCenterId INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(64) NOT NULL,
  streetAddress VARCHAR(100) NOT NULL,
  longitude DOUBLE NOT NULL,
  latitude DOUBLE NOT NULL,
  username VARCHAR(32) NOT NULL,
  PRIMARY KEY (donationCenterId),
  UNIQUE (username)
);

CREATE TABLE IF NOT EXISTS Wishlist (
  donationCenterId INT NOT NULL,
  itemId INT NOT NULL,
  PRIMARY KEY (donationCenterId, itemId),
  FOREIGN KEY (donationCenterId) REFERENCES DonationCenters(donationCenterId),
  FOREIGN KEY (itemId) REFERENCES CategoryItems(itemId)
);

CREATE TABLE IF NOT EXISTS Boxes (
  boxId INT NOT NULL AUTO_INCREMENT,
  donationCenterId INT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completedOn DATETIME,
  PRIMARY KEY (boxId),
  FOREIGN KEY (donationCenterId) REFERENCES DonationCenters(donationCenterId)
);

CREATE TABLE IF NOT EXISTS BoxItems (
  boxItemId INT NOT NULL AUTO_INCREMENT,
  boxId INT NOT NULL,
  itemId INT NOT NULL,
  value DOUBLE NOT NULL,
  PRIMARY KEY (boxItemId),
  FOREIGN KEY (boxId) REFERENCES Boxes(boxId),
  FOREIGN KEY (itemId) REFERENCES CategoryItems(itemId)
);