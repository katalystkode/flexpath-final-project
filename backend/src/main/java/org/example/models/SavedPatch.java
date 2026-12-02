package org.example.models;

import com.fasterxml.jackson.databind.JsonNode;

/*
Class for saved patch, which represents the combination of rack modules, connections and knob positions (saved as patch data)
it takes to produce a specific sound, commonly known as a synthesizer patch
"Patches" are the groups users are creating/updating/deleting (per assignment requirement)
*/

public class SavedPatch {
    private String id;
    private String username;
    private String name;
    private boolean isPublic;
    private JsonNode patchData;

    // Empty constructor
    public SavedPatch() {}

    // Initializing constructor
    public SavedPatch(String id, String username, String name, boolean isPublic, JsonNode patchData) {
        this.id =  id;
        this.username = username;
        this.name = name;
        this.isPublic = isPublic;
        this.patchData = patchData;
    }

    // Getters & setters
    public String getId() { return id; }
    public void setId(String id) {
        this.id = id;
    }
    public String getUsername() { return username; }
    public void setUsername(String username) {
        this.username = username;
    }
    public String getName() { return name; }
    public void setName(String name) {
        this.name = name;
    }
    public boolean getIsPublic() { return isPublic; }
    public void setIsPublic(boolean isPublic) {
        this.isPublic = isPublic;
    }
    public JsonNode getPatchData() { return patchData; }
    public void setPatchData(JsonNode patchData) {
        this.patchData = patchData;
    }
}
