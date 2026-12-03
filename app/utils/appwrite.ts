import { Account, Client, TablesDB } from 'appwrite'

export interface AppwriteKit {
  account: Account
  tables: TablesDB
  databaseId: string
  tableId: string
}

let kit: AppwriteKit | null | undefined

/** De tabel met één rij per gebruiker; de rij-id is de gebruikers-id. */
export const BUDGET_TABLE = 'budgets'

/**
 * De Appwrite-koppeling, of null als Kuza (nog) niet gekoppeld is.
 * Zonder koppeling werkt de app volledig lokaal.
 */
export function getAppwrite(): AppwriteKit | null {
  if (kit !== undefined) return kit
  const config = useRuntimeConfig().public as { appwriteEndpoint?: string, appwriteProject?: string, appwriteDatabase?: string }

  if (!config.appwriteEndpoint || !config.appwriteProject) {
    kit = null

    return kit
  }

  const client = new Client().setEndpoint(config.appwriteEndpoint).setProject(config.appwriteProject)

  kit = {
    account: new Account(client),
    tables: new TablesDB(client),
    databaseId: config.appwriteDatabase || 'kuza',
    tableId: BUDGET_TABLE,
  }

  return kit
}
