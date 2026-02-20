/*import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpExchange;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class ApiServer {

    private final RootTree tree;
    private final SchemaHashTable schemas;
    private final MorphologicalGenerator generator;

    public ApiServer(RootTree t, SchemaHashTable s, MorphologicalGenerator g) {
        this.tree = t;
        this.schemas = s;
        this.generator = g;
    }

    public void start(int port) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);

        // ───────────────────────────────────────────────
        // Endpoint : /api/racines  → liste toutes les racines
        server.createContext("/api/racines", exchange -> {
            if ("GET".equals(exchange.getRequestMethod())) {
                List<String> racines = collectRacines(tree.root);
                String json = "{\"racines\": " + racines + "}";
                sendJson(exchange, 200, json);
            } else {
                sendText(exchange, 405, "Méthode non autorisée");
            }
        });

        // ───────────────────────────────────────────────
        // Endpoint : /api/generer?racine=كتب&schemas=فاعل,مفعول
        server.createContext("/api/generer", exchange -> {
            if ("GET".equals(exchange.getRequestMethod())) {
                String query = exchange.getRequestURI().getQuery();
                String racine = getQueryParam(query, "racine");
                String schemasStr = getQueryParam(query, "schemas");

                if (racine == null || schemasStr == null) {
                    sendText(exchange, 400, "Paramètres requis : racine et schemas");
                    return;
                }

                List<String> schemaList = Arrays.asList(schemasStr.split(","));
                List<String> result = genererMots(racine.trim(), schemaList);

                String json = "{\"mots\": " + result + "}";
                sendJson(exchange, 200, json);
            } else {
                sendText(exchange, 405, "Méthode non autorisée");
            }
        });

        // ───────────────────────────────────────────────
        // CORS simple (pour autoriser Angular depuis localhost:4200)
        server.createContext("/api", exchange -> {
            exchange.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
            exchange.getResponseHeaders().add("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
            exchange.getResponseHeaders().add("Access-Control-Allow-Headers", "*");
            if ("OPTIONS".equals(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }
        });

        server.setExecutor(null);
        server.start();

        System.out.println("Serveur API démarré sur http://localhost:" + port);
        System.out.println("Testez : http://localhost:" + port + "/api/racines");
        System.out.println("Testez : http://localhost:" + port + "/api/generer?racine=كتب&schemas=فاعل,مفعول");
    }

    // ───────────────────────────────────────────────
    // Méthodes utilitaires
    private List<String> collectRacines(RootNode node) {
        List<String> list = new ArrayList<>();
        collectInOrder(node, list);
        return list;
    }

    private void collectInOrder(RootNode node, List<String> list) {
        if (node != null) {
            collectInOrder(node.left, list);
            list.add("\"" + node.root + "\"");
            collectInOrder(node.right, list);
        }
    }

    private List<String> genererMots(String racine, List<String> schemaIds) {
        List<String> result = new ArrayList<>();
        RootNode node = tree.search(tree.root, racine);
        if (node == null) return result;

        for (String sch : schemaIds) {
            String mot = generator.generateWord(racine, sch.trim());
            if (mot != null && !mot.trim().isEmpty()) {
                result.add("\"" + mot + "\"");
            }
        }
        return result;
    }

    private String getQueryParam(String query, String key) {
        if (query == null) return null;
        for (String param : query.split("&")) {
            String[] pair = param.split("=");
            if (pair.length == 2 && pair[0].equals(key)) {
                return java.net.URLDecoder.decode(pair[1], StandardCharsets.UTF_8);
            }
        }
        return null;
    }

    private void sendJson(HttpExchange ex, int code, String body) throws IOException {
        byte[] response = body.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(code, response.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(response);
        }
    }

    private void sendText(HttpExchange ex, int code, String msg) throws IOException {
        byte[] response = msg.getBytes(StandardCharsets.UTF_8);
        ex.sendResponseHeaders(code, response.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(response);
        }
    }

    // Point d'entrée pour lancer le serveur au lieu du menu CLI
    public static void main(String[] args) throws Exception {
        RootTree tree = new RootTree();
        tree.loadFromFile("roots.txt");

        SchemaHashTable schemas = new SchemaHashTable();

        // Ajoute tes schémas ici (sans rule)
        schemas.add(new Schema("فاعل",   "Nom d'agent (celui qui fait)"));
        schemas.add(new Schema("مفعول",  "Participe passif"));
        schemas.add(new Schema("افتعل",  "Forme VIII (réflexif / réciproque)"));
        schemas.add(new Schema("فعّل",   "Forme II (causatif / intensif)"));
        schemas.add(new Schema("تفاعل",  "Forme VI (réciproque)"));
        schemas.add(new Schema("استفعل", "Forme X (demander / considérer)"));

        MorphologicalGenerator gen = new MorphologicalGenerator(tree, schemas);

        new ApiServer(tree, schemas, gen).start(8080);
    }
}*/