-- CreateTable
CREATE TABLE "dataset_versions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "label" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "buildManifest" TEXT NOT NULL,
    "sources" TEXT NOT NULL,
    "methods" TEXT NOT NULL,
    "disorders" TEXT NOT NULL,
    "factors" TEXT NOT NULL,
    "loadings" TEXT NOT NULL,
    "rg" TEXT NOT NULL,
    "coords" TEXT NOT NULL,
    "loci" TEXT NOT NULL
);

-- CreateIndex
CREATE INDEX "dataset_versions_isActive_idx" ON "dataset_versions"("isActive");
