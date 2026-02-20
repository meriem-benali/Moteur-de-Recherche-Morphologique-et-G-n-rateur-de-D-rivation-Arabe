import java.io.BufferedReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.io.FileInputStream;
import java.io.InputStreamReader;
public class RootTree {
    RootNode root;

    // Fonction d'insertion
    public RootNode insert(RootNode node, String key) {
        if (node == null) return new RootNode(key);

        int cmp = key.compareTo(node.root);
        if (cmp < 0) {
            node.left = insert(node.left, key);
        } else if (cmp > 0) {
            node.right = insert(node.right, key);
        } else {
            return node; // Duplicata ignorée
        }

        node.height = 1 + Math.max(height(node.left), height(node.right));
        int balance = getBalance(node);

        // Rotations AVL (implémentez leftRotate, rightRotate, etc.)
        if (balance > 1 && key.compareTo(node.left.root) < 0) {
            return rightRotate(node);
        }
        if (balance < -1 && key.compareTo(node.right.root) > 0) {
            return leftRotate(node);
        }
        if (balance > 1 && key.compareTo(node.left.root) > 0) {
            node.left = leftRotate(node.left);
            return rightRotate(node);
        }
        if (balance < -1 && key.compareTo(node.right.root) < 0) {
            node.right = rightRotate(node.right);
            return leftRotate(node);
        }
        return node;
    }

    // Implémentez leftRotate, rightRotate, height, getBalance (code standard AVL)

    private int height(RootNode node) {
        return node == null ? 0 : node.height;
    }

    private int getBalance(RootNode node) {
        return node == null ? 0 : height(node.left) - height(node.right);
    }

    private RootNode rightRotate(RootNode y) {
        RootNode x = y.left;
        RootNode T2 = x.right;
        x.right = y;
        y.left = T2;
        y.height = Math.max(height(y.left), height(y.right)) + 1;
        x.height = Math.max(height(x.left), height(x.right)) + 1;
        return x;
    }

    private RootNode leftRotate(RootNode x) {
        RootNode y = x.right;
        RootNode T2 = y.left;
        y.left = x;
        x.right = T2;
        x.height = Math.max(height(x.left), height(x.right)) + 1;
        y.height = Math.max(height(y.left), height(y.right)) + 1;
        return y;
    }

    // Recherche
    public RootNode search(RootNode node, String key) {
        if (node == null || key.equals(node.root)) return node;
        return key.compareTo(node.root) < 0 ? search(node.left, key) : search(node.right, key);
    }

    // Affichage structuré (in-order traversal)
    public void display(RootNode node) {
        if (node != null) {
            display(node.left);
            System.out.println("Racine: " + node.root);
            System.out.println("Dérivés: " + node.derivedWords);
            System.out.println("Fréquences: " + node.frequencies);
            display(node.right);
        }
    }

    // Charger depuis fichier
    public void loadFromFile(String filename) throws IOException {
        try (BufferedReader br = new BufferedReader(
                new InputStreamReader(new FileInputStream(filename), StandardCharsets.UTF_8))) {
            String line;
            while ((line = br.readLine()) != null) {
                root = insert(root, line.trim());
            }
        }
    }
    public void displayDerivedByRoot(String rootStr) {
        RootNode node = search(root, rootStr);
        if (node != null) {
            System.out.println("Dérivés pour " + rootStr + ": " + node.derivedWords);
            System.out.println("Fréquences: " + node.frequencies);
        }
    }
    /**
     * Ajoute une nouvelle racine trilitère à l'arbre.
     * Vérifie la longueur et l'existence avant insertion.
     *
     * @param newRoot la nouvelle racine (ex: "كتب")
     * @return true si la racine a été ajoutée, false si elle existait déjà ou invalide
     */
    public boolean addRoot(String newRoot) {
        if (newRoot == null || newRoot.trim().isEmpty()) {
            System.out.println("Erreur : Aucune racine fournie.");
            return false;
        }

        String cleaned = newRoot.trim();

        if (cleaned.length() != 3) {
            System.out.println("Erreur : Une racine trilitère doit contenir exactement 3 lettres. (" + cleaned + ")");
            return false;
        }

        // Vérifier si elle existe déjà
        if (search(root, cleaned) != null) {
            System.out.println("La racine \"" + cleaned + "\" existe déjà dans l'arbre.");
            return false;
        }

        // Insertion
        root = insert(root, cleaned);
        System.out.println("Succès : Racine \"" + cleaned + "\" ajoutée dans l'arbre.");
        return true;
    }
    /**
     * Modifie une racine existante en la remplaçant par une nouvelle.
     * (supprime l'ancienne puis insère la nouvelle)
     *
     * @param oldRoot la racine actuelle à modifier
     * @param newRoot la nouvelle valeur
     * @return true si la modification a réussi, false sinon
     */
    public boolean modifyRoot(String oldRoot, String newRoot) {
        if (oldRoot == null || oldRoot.trim().isEmpty() || newRoot == null || newRoot.trim().isEmpty()) {
            System.out.println("Erreur : Racine vide ou null.");
            return false;
        }

        String oldClean = oldRoot.trim();
        String newClean = newRoot.trim();

        if (newClean.length() != 3) {
            System.out.println("Erreur : La nouvelle racine doit avoir exactement 3 lettres.");
            return false;
        }

        // Vérifier que l'ancienne existe
        RootNode found = search(root, oldClean);
        if (found == null) {
            System.out.println("Erreur : La racine \"" + oldClean + "\" n'existe pas.");
            return false;
        }

        // Vérifier que la nouvelle n'existe pas déjà (éviter doublon)
        if (search(root, newClean) != null) {
            System.out.println("Erreur : La racine \"" + newClean + "\" existe déjà.");
            return false;
        }

        // Étape 1 : supprimer l'ancienne
        root = delete(root, oldClean);

        // Étape 2 : insérer la nouvelle
        root = insert(root, newClean);

        System.out.println("Succès : Racine \"" + oldClean + "\" remplacée par \"" + newClean + "\".");
        return true;
    }

    /**
     * Supprime une racine de l'arbre AVL.
     *
     * @param rootToRemove la racine à supprimer
     * @return true si supprimée, false sinon
     */
    public boolean removeRoot(String rootToRemove) {
        if (rootToRemove == null || rootToRemove.trim().isEmpty()) {
            System.out.println("Erreur : Racine vide ou null.");
            return false;
        }

        String cleaned = rootToRemove.trim();

        RootNode found = search(root, cleaned);
        if (found == null) {
            System.out.println("La racine \"" + cleaned + "\" n'existe pas.");
            return false;
        }

        root = delete(root, cleaned);
        System.out.println("Succès : Racine \"" + cleaned + "\" supprimée.");
        return true;
    }
    // Suppression dans AVL - version standard
    private RootNode delete(RootNode node, String key) {
        if (node == null) {
            return null;
        }

        int cmp = key.compareTo(node.root);

        if (cmp < 0) {
            node.left = delete(node.left, key);
        } else if (cmp > 0) {
            node.right = delete(node.right, key);
        } else {
            // Noeud trouvé - cas de suppression

            // Cas 1 : feuille ou un seul enfant
            if (node.left == null) {
                return node.right;
            } else if (node.right == null) {
                return node.left;
            }

            // Cas 2 : deux enfants - trouver le successeur (minimum du sous-arbre droit)
            RootNode successor = minValueNode(node.right);
            node.root = successor.root;

            // Supprimer le successeur
            node.right = delete(node.right, successor.root);
        }

        // Mise à jour de la hauteur
        node.height = 1 + Math.max(height(node.left), height(node.right));

        // Rééquilibrage
        int balance = getBalance(node);

        // Cas Left Left
        if (balance > 1 && getBalance(node.left) >= 0) {
            return rightRotate(node);
        }

        // Cas Left Right
        if (balance > 1 && getBalance(node.left) < 0) {
            node.left = leftRotate(node.left);
            return rightRotate(node);
        }

        // Cas Right Right
        if (balance < -1 && getBalance(node.right) <= 0) {
            return leftRotate(node);
        }

        // Cas Right Left
        if (balance < -1 && getBalance(node.right) > 0) {
            node.right = rightRotate(node.right);
            return leftRotate(node);
        }

        return node;
    }

    // Trouver le noeud avec la plus petite valeur (successeur)
    private RootNode minValueNode(RootNode node) {
        RootNode current = node;
        while (current.left != null) {
            current = current.left;
        }
        return current;
    }
        // Dans la classe RootTree
    public int getRootsCount() {
        return countNodes(root);
    }

    private int countNodes(RootNode node) {
        if (node == null) return 0;
        return 1 + countNodes(node.left) + countNodes(node.right);
    }
}