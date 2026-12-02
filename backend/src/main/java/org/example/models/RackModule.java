package org.example.models;

import com.fasterxml.jackson.databind.JsonNode;

/*
Class for rack module, which represents one instance of a module in a specific user's active rack
"Rack modules" are the items users are creating/updating/deleting (per assignment requirement)
The user searches the module database, adding modules to their "active rack"
An instance ID is created for each module added (for duplicate module instances)
The user then creates calibration data using the app interface, which can be edited or deleted
All the rack modules the user adds and calibrates comprise their "active rack," essentially the user's library
The user can then later create groupings out of the rack modules in their active rack, creating a "patch"
The entire rack_modules table is a compilation of every user in the database's active racks
*/

public class RackModule {
    private String instanceId;
    private String username;
    private String moduleId;
    private JsonNode calibration;

    // Empty constructor
    public RackModule() {}

    // Initializing constructor
    public RackModule(String instanceId, String username, String moduleId, JsonNode calibration) {
        this.instanceId = instanceId;
        this.username = username;
        this.moduleId = moduleId;
        this.calibration = calibration;
    }

    // Getters & setters
    public String getInstanceId() { return instanceId; }
    public void setInstanceId(String instanceId) {
        this.instanceId = instanceId;
    }
    public String getUsername() { return username; }
    public void setUsername(String username) {
        this.username = username;
    }
    public String getModuleId() { return moduleId; }
    public void setModuleId(String moduleId) {
        this.moduleId = moduleId;
    }
    public JsonNode getCalibration() { return calibration; }
    public void setCalibration(JsonNode calibration) {
        this.calibration = calibration;
    }
}
