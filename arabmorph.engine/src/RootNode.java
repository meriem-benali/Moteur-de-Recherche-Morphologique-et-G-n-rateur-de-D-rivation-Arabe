import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class RootNode {
    String root; // Racine arabe (ex: "كتب")
    List<String> derivedWords = new ArrayList<>(); // Liste des mots dérivés validés
    Map<String, Integer> frequencies = new HashMap<>(); // Fréquence par mot dérivé
    int height = 1; // Pour AVL
    RootNode left, right;

    public RootNode(String root) {
        this.root = root;
    }

    public void addDerivedWord(String word, int increment) {
        if (word == null || word.trim().isEmpty()) {
            return;
        }

        // Si le mot existe déjà → on incrémente la fréquence
        if (derivedWords.contains(word)) {
            int currentFreq = frequencies.getOrDefault(word, 0);
            frequencies.put(word, currentFreq + increment);
        } else {
            // Nouveau mot → on l'ajoute avec la fréquence initiale
            derivedWords.add(word);
            frequencies.put(word, increment);
        }
    }
}