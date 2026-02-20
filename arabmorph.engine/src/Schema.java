public class Schema {
    String id;           // ex: "فاعل", "مفعول", "افتعل"
    String abstractRep;  // description (optionnel)

    public Schema(String id, String abstractRep) {
        this.id = id;
        this.abstractRep = abstractRep;
    }
}