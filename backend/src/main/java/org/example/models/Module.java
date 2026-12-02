package org.example.models;

// Model class for modules
public class Module {
    private String id;
    private String name;
    private String brand;
    private int hp;
    private int u;
    private String type;
    private String image;

    // Empty constructor
    public Module() {}

    // Initializing constructor
    public Module(String id, String name, String brand, int hp, int u, String type, String image) {
        this.id = id;
        this.name = name;
        this.brand = brand;
        this.hp = hp;
        this.u = u;
        this.type = type;
        this.image = image;
    }

    // Getters & setters

    public String getId() { return id; }
    public void setId(String id) {
        this.id = id;
    }
    public String getName() { return name; }
    public void setName(String name) {
        this.name = name;
    }
    public String getBrand() { return brand; }
    public void setBrand(String brand) {
        this.brand = brand;
    }
    public int getHp() { return hp; }
    public void setHp(int hp) {
        this.hp = hp;
    }
    public int getU() { return u; }
    public void setU(int u) {
        this.u = u;
    }
    public String getType() { return type; }
    public void setType(String type) {
        this.type = type;
    }
    public String getImage() { return image; }
    public void setImage(String image) {
        this.image = image;
    }
}
