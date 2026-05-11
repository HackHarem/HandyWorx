-- Handy Worx App - MS SQL Database Schema
-- Run this script to create the database and tables

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'HandyWorxDB')
BEGIN
    CREATE DATABASE HandyWorxDB;
END
GO

USE HandyWorxDB;
GO

-- Users table (all login accounts: Admin, Client, Service Provider)
IF OBJECT_ID('dbo.Users', 'U') IS NOT NULL DROP TABLE dbo.Users;
CREATE TABLE dbo.Users (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Email NVARCHAR(255) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    FullName NVARCHAR(255) NOT NULL,
    Phone NVARCHAR(50) NULL,
    Role NVARCHAR(20) NOT NULL CHECK (Role IN ('Admin', 'Client', 'ServiceProvider')),
    IsActive BIT NOT NULL DEFAULT 1,
    AvatarUrl NVARCHAR(500) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
CREATE UNIQUE INDEX IX_Users_Email ON dbo.Users(Email);

-- Service provider profile (extends User for providers)
IF OBJECT_ID('dbo.ServiceProviderProfiles', 'U') IS NOT NULL DROP TABLE dbo.ServiceProviderProfiles;
CREATE TABLE dbo.ServiceProviderProfiles (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL UNIQUE,
    BusinessName NVARCHAR(255) NULL,
    Bio NVARCHAR(MAX) NULL,
    ServiceArea NVARCHAR(255) NULL,
    LocationLat FLOAT NULL,
    LocationLng FLOAT NULL,
    LocationAddress NVARCHAR(500) NULL,
    WorkPhotosJson NVARCHAR(MAX) NULL,
    CONSTRAINT FK_ServiceProviderProfiles_User FOREIGN KEY (UserId) REFERENCES dbo.Users(Id) ON DELETE CASCADE
);

-- Services offered by providers (name, description, price)
IF OBJECT_ID('dbo.Services', 'U') IS NOT NULL DROP TABLE dbo.Services;
CREATE TABLE dbo.Services (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    ProviderUserId INT NOT NULL,
    Name NVARCHAR(255) NOT NULL,
    Description NVARCHAR(MAX) NULL,
    Category NVARCHAR(100) NULL,
    Price DECIMAL(10,2) NOT NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT FK_Services_User FOREIGN KEY (ProviderUserId) REFERENCES dbo.Users(Id) ON DELETE CASCADE
);
CREATE INDEX IX_Services_ProviderUserId ON dbo.Services(ProviderUserId);

-- Complaints from clients (Admin sees these with contact details)
IF OBJECT_ID('dbo.Complaints', 'U') IS NOT NULL DROP TABLE dbo.Complaints;
CREATE TABLE dbo.Complaints (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    ClientUserId INT NULL,
    ContactName NVARCHAR(255) NOT NULL,
    ContactEmail NVARCHAR(255) NOT NULL,
    ContactPhone NVARCHAR(50) NULL,
    Subject NVARCHAR(500) NOT NULL,
    Message NVARCHAR(MAX) NOT NULL,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Open' CHECK (Status IN ('Open', 'InProgress', 'Resolved', 'Closed')),
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT FK_Complaints_Client FOREIGN KEY (ClientUserId) REFERENCES dbo.Users(Id) ON DELETE SET NULL
);
CREATE INDEX IX_Complaints_ClientUserId ON dbo.Complaints(ClientUserId);
CREATE INDEX IX_Complaints_Status ON dbo.Complaints(Status);

-- Run database/seed-admin.js (from backend) to create default admin after first deploy.
-- Default: admin@handyworx.com / Admin@123
GO
