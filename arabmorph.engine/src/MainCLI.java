public static void main(String[] args) {
    try {
        RootTree tree = new RootTree();
        SchemaHashTable schemas = new SchemaHashTable();
        MorphologicalGenerator gen = new MorphologicalGenerator(tree, schemas);

        SimpleHttpServer server = new SimpleHttpServer(tree, schemas, gen);
        server.start(8080);  // ← port au choix

        // Garder le programme vivant
        System.out.println("Appuyez sur Entrée pour arrêter le serveur...");
        new BufferedReader(new InputStreamReader(System.in)).readLine();

        server.stop();

    } catch (Exception e) {
        e.printStackTrace();
    }
}