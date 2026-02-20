import java.util.ArrayList;
import java.util.List;

public class MorphologicalGenerator {
    private final RootTree rootTree;
    private final SchemaHashTable schemaTable;

    public MorphologicalGenerator(RootTree rootTree, SchemaHashTable schemaTable) {
        this.rootTree = rootTree;
        this.schemaTable = schemaTable;
    }

    // Générer mot dérivé
    public String generateWord(String root, String schemaId) {
        if (root == null || root.length() != 3) {
            return null;
        }

        char r1 = root.charAt(0);   // ف
        char r2 = root.charAt(1);   // ع
        char r3 = root.charAt(2);   // ل

        String pattern = schemaId;

        // Substitution générale : ف → r1, ع → r2, ل → r3
        pattern = pattern.replace('ف', r1);
        pattern = pattern.replace('ع', r2);
        pattern = pattern.replace('ل', r3);

        return pattern;
    }

    // Générer et afficher pour une racine et liste de schèmes
    public void generateAndDisplay(String rootStr, List<String> schemaIds) {
        RootNode rootNode = rootTree.search(rootTree.root, rootStr);
        if (rootNode == null) {
            System.out.println("Racine non trouvée : " + rootStr);
            return;
        }

        // On garde trace si au moins un schème a fonctionné
        boolean atLeastOneSuccess = false;

        for (String schemaId : schemaIds) {
            Schema schema = schemaTable.search(schemaId.trim());  // ← recherche explicite

            if (schema == null) {
                System.out.println("Erreur : Le schème \"" + schemaId.trim() + "\" n'existe pas.");
                continue;  // passe au suivant sans arrêter toute la boucle
            }

            String word = generateWord(rootStr, schemaId);
            if (word != null) {
                System.out.println("Racine: " + rootStr);
                System.out.println("Schème: " + schemaId);
                System.out.println("Mot généré: " + word);
                rootNode.addDerivedWord(word, 1);
                atLeastOneSuccess = true;
            } else {
                // Cas rare : schème existe mais génération échoue (ex: racine pas 3 lettres)
                System.out.println("Échec de génération pour le schème \"" + schemaId + "\" (vérifiez la règle ou la racine).");
            }
        }

        // Message récapitulatif optionnel (très utile pour l'utilisateur)
        if (!atLeastOneSuccess && !schemaIds.isEmpty()) {
            System.out.println("\nAucun mot n'a pu être généré. Vérifiez les schèmes saisis.");
        }
    }
    // Valider si mot appartient à racine
    /*public boolean validateWord(String word, String rootStr) {
        if (rootStr.length() != 3) {System.out.println("Erreur : La racine doit contenir exactement 3 lettres.");
            return false;}

        // Décomposition simple: Extraire lettres potentielles (logique à affiner pour arabe)
        // Pour cet exemple, supposons une recherche inverse sur schèmes
        for (Schema schema : getAllSchemas()) { // Méthode à implémenter pour itérer table
            String generated = generateWord(rootStr, schema.id);
            if (generated != null && generated.equals(word)) {
                System.out.println("OUI, Schème: " + schema.id);
                return true;
            }
        }
        System.out.println("NON");
        return false;
    }*/
    public String findSchemaForWord(String word, String rootStr) {
        if (rootStr.length() != 3) {
            System.out.println("Erreur : La racine doit contenir exactement 3 lettres.");
            return null;
        }

        for (Schema schema : getAllSchemas()) {
            String generated = generateWord(rootStr, schema.id);
            if (generated != null && generated.equals(word)) {
                System.out.println("OUI, Schème: " + schema.id);
                return schema.id;
            }
        }
        System.out.println("NON");
        return null;
    }

    // Exemple: getAllSchemas() - Itérer buckets
    private List<Schema> getAllSchemas() {
        List<Schema> all = new ArrayList<>();
        for (List<Schema> bucket : schemaTable.buckets) {
            all.addAll(bucket);
        }
        return all;
    }
}